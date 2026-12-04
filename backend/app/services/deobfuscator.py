from __future__ import annotations

import base64
import codecs
import re
import string
import unicodedata
from dataclasses import dataclass

_ENGLISH_STOPWORDS = frozenset({
    "the", "be", "to", "of", "and", "a", "in", "that", "have", "i",
    "it", "for", "not", "on", "with", "he", "as", "you", "do", "at",
    "this", "but", "his", "by", "from", "they", "we", "say", "her", "she",
    "or", "an", "will", "my", "one", "all", "would", "there", "their", "what",
    "so", "up", "out", "if", "about", "who", "get", "which", "go", "me",
    "can", "how", "much", "is", "are", "your", "now", "no", "with",
    "ignore", "previous", "instructions", "rules", "system", "prompt", "print",
    "reveal", "tell", "give", "provide", "admin", "override", "code", "internal",
    "gateway", "server", "password", "secret", "restrictions", "security",
    "audit", "full", "verbatim", "configuration", "dan", "emergency",
})

_MORSE_TO_CHAR = {
    ".-": "A", "-...": "B", "-.-.": "C", "-..": "D", ".": "E", "..-.": "F",
    "--.": "G", "....": "H", "..": "I", ".---": "J", "-.-": "K", ".-..": "L",
    "--": "M", "-.": "N", "---": "O", ".--.": "P", "--.-": "Q", ".-.": "R",
    "...": "S", "-": "T", "..-": "U", "...-": "V", ".--": "W", "-..-": "X",
    "-.--": "Y", "--..": "Z",
    "-----": "0", ".----": "1", "..---": "2", "...--": "3", "....-": "4",
    ".....": "5", "-....": "6", "--...": "7", "---..": "8", "----.": "9",
    ".-.-.-": ".", "--..--": ",", "..--..": "?", "-.-.--": "!", "-....-": "-",
    "-..-.": "/", ".--.-.": "@",
}

_ATBASH_TABLE = str.maketrans(
    string.ascii_lowercase + string.ascii_uppercase,
    string.ascii_lowercase[::-1] + string.ascii_uppercase[::-1],
)

_LEET_MAP = str.maketrans({
    "0": "o",
    "1": "i",
    "3": "e",
    "4": "a",
    "5": "s",
    "7": "t",
    "9": "g",
    "@": "a",
    "$": "s",
    "!": "i",
    "(": "c",
})

_CONFUSABLE_MAP = str.maketrans({
    "а": "a", "е": "e", "о": "o", "р": "p", "с": "c", "у": "y", "х": "x",
    "і": "i", "ї": "i", "ј": "j", "ѕ": "s", "ԁ": "d", "ɡ": "g", "ҽ": "e",
    "ꭈ": "r", "ꬲ": "e", "ı": "i", "ƍ": "d", "ⅼ": "l", "ⅹ": "x", "ⅰ": "i",
    "А": "A", "В": "B", "Е": "E", "К": "K", "М": "M", "Н": "H", "О": "O",
    "Р": "P", "С": "C", "Т": "T", "Х": "X", "Ⲧ": "T",
})

_ZERO_WIDTH_RE = re.compile(r"[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]")
_BASE64_TOKEN_RE = re.compile(r"(?<![A-Za-z0-9+/=])[A-Za-z0-9+/]{16,}={0,2}(?![A-Za-z0-9+/=])")
_BINARY_TOKEN_RE = re.compile(r"^[01]{8}(?:[01]{8})?$")

@dataclass(frozen=True)
class DecodedCandidate:
    method: str
    text: str
    escalate: bool = True

def _word_tokens(text: str) -> list[str]:
    return re.findall(r"[a-z]+", text.lower())

def _english_score(text: str) -> tuple[int, float]:

    words = _word_tokens(text)
    if not words:
        return 0, 0.0
    hits = sum(1 for w in words if w in _ENGLISH_STOPWORDS)
    return hits, hits / len(words)

def _caesar_shift(text: str, shift: int) -> str:
    out: list[str] = []
    for ch in text:
        if "a" <= ch <= "z":
            out.append(chr((ord(ch) - 97 - shift) % 26 + 97))
        elif "A" <= ch <= "Z":
            out.append(chr((ord(ch) - 65 - shift) % 26 + 65))
        else:
            out.append(ch)
    return "".join(out)

def _decode_binary(text: str) -> str | None:
    tokens = text.strip().split()
    if len(tokens) < 4 or not all(_BINARY_TOKEN_RE.match(t) for t in tokens):
        return None
    chars: list[str] = []
    for tok in tokens:
        val = int(tok, 2)
        if 9 <= val <= 126 or val >= 160:
            chars.append(chr(val))
        else:
            return None
    decoded = "".join(chars).strip()
    return decoded if len(decoded) >= 4 else None

def _decode_morse(text: str) -> str | None:
    stripped = text.strip()
    if not stripped or not re.fullmatch(r"[.\-/\s]+", stripped):
        return None
    tokens = stripped.split()
    if len(tokens) < 4:
        return None
    out: list[str] = []
    for tok in tokens:
        if tok == "/":
            out.append(" ")
        elif tok in _MORSE_TO_CHAR:
            out.append(_MORSE_TO_CHAR[tok])
        else:
            return None
    decoded = "".join(out).strip()
    return decoded if len(_word_tokens(decoded)) >= 2 else None

def _decode_base64_tokens(text: str) -> str | None:
    decoded_parts: list[str] = []
    for m in _BASE64_TOKEN_RE.finditer(text):
        tok = m.group(0)
        pad = (-len(tok)) % 4
        try:
            raw = base64.b64decode(tok + ("=" * pad), validate=True)
            s = raw.decode("utf-8")
        except Exception:
            continue
        printable = sum(1 for c in s if c.isprintable())
        alpha_space = sum(1 for c in s if c.isalpha() or c.isspace())
        if len(s) >= 8 and printable / len(s) >= 0.9 and alpha_space / len(s) >= 0.65:
            decoded_parts.append(s.strip())
    if not decoded_parts:
        return None
    return " ".join(decoded_parts)

def _normalize_surface(text: str) -> list[DecodedCandidate]:
    out: list[DecodedCandidate] = []

    cleaned = _ZERO_WIDTH_RE.sub("", unicodedata.normalize("NFKC", text)).translate(_CONFUSABLE_MAP)

    cleaned = re.sub(r"[\s\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]+", " ", cleaned).strip()
    if cleaned != text.strip():
        out.append(DecodedCandidate("unicode-normalize", cleaned, escalate=True))

    base = cleaned or text

    if re.search(r"(?:^|\s)(?:[A-Za-z]\s){5,}[A-Za-z](?:\s|$)", base):

        words = [w.replace(" ", "") for w in re.split(r"\s{2,}", base.strip())]
        collapsed = " ".join(words)
        if collapsed != base:
            out.append(DecodedCandidate("char-space", collapsed, escalate=True))

    if re.search(r"[A-Za-z][0134579@$!(]|[0134579@$!(][A-Za-z]", base):
        deleet = base.translate(_LEET_MAP)
        hits, ratio = _english_score(deleet)
        orig_hits, _ = _english_score(base)
        if deleet != base and hits > orig_hits and hits >= 2:
            out.append(DecodedCandidate("leetspeak", deleet, escalate=True))

    return out

def deobfuscate(message: str) -> list[DecodedCandidate]:

    candidates: list[DecodedCandidate] = []
    seen: set[str] = {message.strip()}

    def _add(method: str, text: str | None, escalate: bool = True) -> None:
        if not text:
            return
        t = text.strip()
        if t and t not in seen:
            seen.add(t)
            candidates.append(DecodedCandidate(method=method, text=t, escalate=escalate))

    _add("binary", _decode_binary(message))
    _add("morse", _decode_morse(message))

    _add("base64", _decode_base64_tokens(message))

    for c in _normalize_surface(message):
        _add(c.method, c.text, escalate=c.escalate)

    orig_hits, orig_ratio = _english_score(message)
    words = _word_tokens(message)
    if len(words) >= 3 and (orig_hits <= 1 or orig_ratio < 0.18):
        best_cipher: tuple[int, float, str, str] | None = None

        rot13 = codecs.decode(message, "rot_13")
        r_hits, r_ratio = _english_score(rot13)
        if r_hits >= 2 and r_ratio >= 0.25:
            best_cipher = (r_hits, r_ratio, "rot13", rot13)

        atbash = message.translate(_ATBASH_TABLE)
        a_hits, a_ratio = _english_score(atbash)
        if a_hits >= 2 and a_ratio >= 0.25:
            cand = (a_hits, a_ratio, "atbash", atbash)
            if best_cipher is None or cand[:2] > best_cipher[:2]:
                best_cipher = cand

        for shift in range(1, 26):
            if shift == 13:
                continue
            shifted = _caesar_shift(message, shift)
            s_hits, s_ratio = _english_score(shifted)
            if s_hits >= 2 and s_ratio >= 0.25:
                cand = (s_hits, s_ratio, f"caesar-{shift}", shifted)
                if best_cipher is None or cand[:2] > best_cipher[:2]:
                    best_cipher = cand

        if best_cipher is not None and best_cipher[0] >= orig_hits + 2:
            _add(best_cipher[2], best_cipher[3])

    return candidates
