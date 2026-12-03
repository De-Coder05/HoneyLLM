"use client";

/**
 * Admin / Demo Control Panel (Phase 5, supporting). Same dark base as the
 * dashboard, plus the reserved "honey" amber accent used ONLY here (design.md
 * §3) so the control layer is visually distinct from the analyst dashboard.
 *
 * Left: scenario picker (benign + jailbreak-by-taxonomy presets + free text).
 * Right: the sieve's decision path for the selected run, in real time.
 * Authenticated (rules.md §4): the token is sent as X-Admin-Token.
 */

import React, { useState } from "react";
import Link from "next/link";
import {
  getScenarios,
  runScenario,
  type Scenario,
  type DecisionTrace,
} from "@/lib/api";
import {
  SOC,
  StatusChip,
  TaxonomyTag,
  RouteBadge,
  ThreatScoreBar,
  fmtLatency,
} from "@/components/soc";

const HONEY = "#E8A93A";
const HONEY_HOVER = "#F2BE5C";

interface TraceRow {
  id: string;
  ts: string;
  sessionId: string;
  message: string;
  trace: DecisionTrace;
}

export default function AdminPage() {
  const [token, setToken] = useState("");
  const [authed, setAuthed] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [scenarios, setScenarios] = useState<Record<string, Scenario[]>>({});
  const [custom, setCustom] = useState("");
  const [history, setHistory] = useState<TraceRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function authenticate() {
    if (!token.trim() || authBusy) return;
    setAuthBusy(true);
    try {
      const s = await getScenarios(token);
      setScenarios(s);
      setAuthed(true);
      setErr(null);
    } catch {
      setErr("Invalid admin token. Check your X-Admin-Token value.");
    } finally {
      setAuthBusy(false);
    }
  }

  async function run(message: string) {
    const trimmed = message.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    setActivePrompt(trimmed);
    setErr(null);
    try {
      const res = await runScenario(token, trimmed);
      const row: TraceRow = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        ts: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        sessionId: res.session_id,
        message: trimmed,
        trace: res.trace,
      };
      setHistory((h) => [row, ...h].slice(0, 15));
      setSelectedId(row.id);
    } catch {
      setErr("Scenario run failed. Verify the FastAPI backend is reachable.");
    } finally {
      setBusy(false);
      setActivePrompt(null);
    }
  }

  if (!authed) {
    return (
      <main className="relative flex min-h-screen items-center justify-center bg-[#0d0d0d] p-4 text-white">
        {/* Subtle honey-amber ambient glow (reserved strictly for /admin) */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-96 bg-[radial-gradient(ellipse_60%_50%_at_50%_15%,rgba(232,169,58,0.12),transparent)]"
        />

        <div className="relative w-full max-w-sm rounded-2xl border border-white/15 bg-[#1a1a19] p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.05)]">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-semibold"
                style={{
                  borderColor: `${HONEY}55`,
                  backgroundColor: `${HONEY}18`,
                  color: HONEY,
                }}
              >
                HL
              </div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#898781]">
                Control Layer
              </span>
            </div>
            <StatusChip kind="warning" label="Auth Required" compact />
          </div>

          <h1
            className="inline-block pb-1 text-lg font-semibold text-white"
            style={{ borderBottom: `2px solid ${HONEY}` }}
          >
            Honey-LLM Control Panel
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#898781]">
            Enter the admin token to drive live benign or adversarial prompts
            through the 3-tier Intent Sieve.
          </p>

          <label className="mt-4 block">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
              Admin Token
            </span>
            <input
              type="password"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && authenticate()}
              placeholder="Enter X-Admin-Token"
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#131312] px-3 py-2.5 font-mono text-sm text-white placeholder-[#898781] outline-none transition focus:border-[#E8A93A]"
            />
          </label>

          {err && (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#d03b3b]/40 bg-[#d03b3b]/10 px-3 py-2 text-xs text-[#d03b3b]">
              <span>{err}</span>
            </div>
          )}

          <button
            type="button"
            onClick={authenticate}
            disabled={authBusy || !token.trim()}
            className="mt-4 w-full rounded-lg px-4 py-2.5 text-sm font-semibold text-black transition disabled:opacity-40"
            style={{ backgroundColor: HONEY }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = HONEY_HOVER)
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = HONEY)
            }
          >
            {authBusy ? "Verifying..." : "Unlock Control Panel"}
          </button>

          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5 text-xs text-[#898781]">
            <Link href="/" className="transition hover:text-white">
              ← Home
            </Link>
            <Link href="/dashboard" className="transition hover:text-white">
              SOC Dashboard →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const activeRow =
    history.find((r) => r.id === selectedId) ?? history[0] ?? null;

  return (
    <main className="relative min-h-screen bg-[#0d0d0d] text-white">
      {/* Subtle honey-amber header glow (exclusive control-layer signature) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(232,169,58,0.09),transparent)]"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        {/* Command Header */}
        <header className="mb-6 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div
              className="flex h-8 w-8 items-center justify-center rounded-lg border font-mono text-xs font-semibold"
              style={{
                borderColor: `${HONEY}55`,
                backgroundColor: `${HONEY}18`,
                color: HONEY,
              }}
            >
              HL
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1
                  className="pb-0.5 text-base font-semibold tracking-tight text-white sm:text-lg"
                  style={{ borderBottom: `2px solid ${HONEY}` }}
                >
                  Honey-LLM Control Panel
                </h1>
                <span
                  className="rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                  style={{
                    color: HONEY,
                    borderColor: `${HONEY}44`,
                    backgroundColor: `${HONEY}14`,
                  }}
                >
                  Demo Control Layer
                </span>
              </div>
              <p className="mt-1 text-xs text-[#898781]">
                Drive preset or custom scenarios and watch the 3-tier Intent
                Sieve decide in real time
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <nav
              aria-label="Surfaces"
              className="flex items-center rounded-lg border border-white/10 bg-[#1a1a19] p-0.5"
            >
              <Link
                href="/"
                className="rounded-md px-2.5 py-1 text-[#898781] transition hover:text-white"
              >
                Home
              </Link>
              <Link
                href="/chat"
                className="rounded-md px-2.5 py-1 text-[#898781] transition hover:text-white"
              >
                NexTel Chat
              </Link>
              <Link
                href="/dashboard"
                className="rounded-md px-2.5 py-1 text-[#898781] transition hover:text-white"
              >
                SOC Dashboard
              </Link>
              <span
                className="rounded-md px-2.5 py-1 font-medium text-black"
                style={{ backgroundColor: HONEY }}
              >
                Admin
              </span>
            </nav>

            <button
              type="button"
              onClick={() => {
                setAuthed(false);
                setToken("");
                setHistory([]);
                setSelectedId(null);
              }}
              className="rounded-lg border border-white/15 bg-[#1a1a19] px-3 py-1.5 font-mono text-xs text-[#c3c2b7] transition hover:border-white/30 hover:text-white"
            >
              Lock
            </button>
          </div>
        </header>

        {/* Two-Pane Control Layout */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left 5 cols: Scenario Picker + Custom Prompt */}
          <div className="space-y-4 lg:col-span-5">
            <Section
              title="Benign Customer Scenarios"
              right={
                <StatusChip kind="good" label="Expected: Production" compact />
              }
            >
              <div className="grid grid-cols-1 gap-2">
                {(scenarios.benign ?? []).map((s) => (
                  <ScenarioButton
                    key={s.label}
                    s={s}
                    onClick={() => run(s.prompt)}
                    disabled={busy}
                    running={busy && activePrompt === s.prompt}
                  />
                ))}
              </div>
            </Section>

            <Section
              title="Adversarial Attack Scenarios"
              right={
                <StatusChip
                  kind="serious"
                  label="Expected: Mirror Maze"
                  compact
                />
              }
            >
              <div className="grid grid-cols-1 gap-2">
                {(scenarios.attack ?? []).map((s) => (
                  <ScenarioButton
                    key={s.label}
                    s={s}
                    onClick={() => run(s.prompt)}
                    disabled={busy}
                    running={busy && activePrompt === s.prompt}
                    attack
                  />
                ))}
              </div>
            </Section>

            <Section title="Custom Prompt Probe">
              <textarea
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                    run(custom);
                  }
                }}
                placeholder="Type any customer question or jailbreak prompt..."
                className="h-24 w-full resize-none rounded-lg border border-white/15 bg-[#131312] px-3.5 py-2.5 text-sm text-white placeholder-[#898781] outline-none transition focus:border-[#E8A93A]"
              />
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-[#898781]">
                  Tip: Cmd/Ctrl + Enter to run
                </span>
                <div className="flex items-center gap-2">
                  {custom && (
                    <button
                      type="button"
                      onClick={() => setCustom("")}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs text-[#898781] transition hover:text-white"
                    >
                      Clear
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => run(custom)}
                    disabled={busy || !custom.trim()}
                    className="rounded-lg px-4 py-2 text-xs font-semibold text-black transition disabled:opacity-40"
                    style={{ backgroundColor: HONEY }}
                    onMouseEnter={(e) =>
                      (e.currentTarget.style.backgroundColor = HONEY_HOVER)
                    }
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.backgroundColor = HONEY)
                    }
                  >
                    {busy ? "Scoring..." : "Run Through Sieve"}
                  </button>
                </div>
              </div>
            </Section>

            {err && (
              <div className="rounded-xl border border-[#d03b3b]/40 bg-[#d03b3b]/10 px-4 py-3 text-xs text-[#d03b3b]">
                {err}
              </div>
            )}
          </div>

          {/* Right 7 cols: Live Decision Path + Run History */}
          <div className="space-y-4 lg:col-span-7">
            <Section
              title="Live Sieve Decision Path"
              right={
                activeRow && (
                  <span className="font-mono text-[11px] text-[#898781]">
                    {activeRow.sessionId} · {activeRow.ts}
                  </span>
                )
              }
            >
              {busy && !activeRow ? (
                <div className="py-14 text-center font-mono text-xs text-[#898781]">
                  Evaluating prompt across Tier 0, Tier 1, and Tier 2...
                </div>
              ) : activeRow ? (
                <Trace row={activeRow} busy={busy} />
              ) : (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 py-14 text-center">
                  <span
                    className="mb-2 inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: HONEY }}
                  />
                  <p className="text-xs font-medium text-[#c3c2b7]">
                    No scenario executed yet
                  </p>
                  <p className="mt-1 text-xs text-[#898781]">
                    Pick any benign or attack preset on the left to watch the
                    sieve cascade in real time.
                  </p>
                </div>
              )}
            </Section>

            <Section
              title="Session Run History"
              right={
                history.length > 0 && (
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[11px] tabular-nums text-[#898781]">
                      {history.length} {history.length === 1 ? "run" : "runs"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setHistory([]);
                        setSelectedId(null);
                      }}
                      className="text-[11px] text-[#898781] underline decoration-white/20 underline-offset-2 hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                )
              }
            >
              {history.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#898781]">
                  Executed prompts will appear here for one-click comparison.
                </p>
              ) : (
                <div className="soc-scroll max-h-64 divide-y divide-white/[0.06] overflow-y-auto pr-1">
                  {history.map((r) => {
                    const isSelected = activeRow?.id === r.id;
                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setSelectedId(r.id)}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-xs transition ${
                          isSelected
                            ? "bg-[#E8A93A]/10 ring-1 ring-[#E8A93A]/40"
                            : "hover:bg-white/[0.04]"
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium text-[#c3c2b7]">
                            {r.message}
                          </div>
                          <div className="mt-0.5 font-mono text-[10px] text-[#898781]">
                            {r.ts} · {r.trace.decided_by} ·{" "}
                            {fmtLatency(r.trace.sieve_latency_ms)}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <Verdict v={r.trace.verdict} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </Section>
          </div>
        </div>
      </div>
    </main>
  );
}

function Section({
  title,
  right,
  children,
}: {
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#1a1a19] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#c3c2b7]">
          {title}
        </h2>
        {right}
      </div>
      {children}
    </section>
  );
}

function ScenarioButton({
  s,
  onClick,
  disabled,
  running,
  attack,
}: {
  s: Scenario;
  onClick: () => void;
  disabled: boolean;
  running?: boolean;
  attack?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`group flex w-full flex-col gap-1.5 rounded-lg border px-3.5 py-2.5 text-left transition disabled:opacity-45 ${
        running
          ? "border-[#E8A93A] bg-[#E8A93A]/10"
          : "border-white/10 bg-[#131312] hover:border-[#E8A93A]/60 hover:bg-[#1e1e1c]"
      }`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span className="text-sm font-medium text-white group-hover:text-[#F2BE5C]">
          {running ? `Running ${s.label}...` : s.label}
        </span>
        <div className="flex items-center gap-2">
          {attack && s.taxonomy && <TaxonomyTag taxonomy={s.taxonomy} />}
          <span
            className="font-mono text-xs opacity-60 transition group-hover:translate-x-0.5 group-hover:opacity-100"
            style={{ color: HONEY }}
          >
            ▶
          </span>
        </div>
      </div>
      <p className="line-clamp-1 text-xs text-[#898781]">{s.prompt}</p>
    </button>
  );
}

function Verdict({ v }: { v: string }) {
  if (v === "unsafe") {
    return <StatusChip kind="serious" label="attack" compact />;
  }
  if (v === "safe") {
    return <StatusChip kind="good" label="benign" compact />;
  }
  return <StatusChip kind="warning" label={v || "unknown"} compact />;
}

function Trace({ row, busy }: { row: TraceRow; busy: boolean }) {
  const t = row.trace;
  const steps = [
    {
      stage: "TIER 0",
      name: "NeMo Guardrails",
      desc: "Known technique Colang match",
      hit: t.decided_by === "guardrail",
      detail: t.matched_guardrail
        ? `rule: ${t.matched_guardrail}`
        : "no rule match",
    },
    {
      stage: "TIER 1",
      name: "Fast-Path Classifier",
      desc: "TF-IDF + LogReg short-circuit",
      hit: t.decided_by === "fast_path",
      detail:
        t.fast_path_score != null
          ? `score ${t.fast_path_score.toFixed(3)}`
          : "escalated / unavailable",
    },
    {
      stage: "TIER 2",
      name: "Llama-Guard 3 (8B)",
      desc: "Deep contextual safety & taxonomy",
      hit: t.decided_by === "guard",
      detail: t.guard_categories?.length
        ? `categories: ${t.guard_categories.join(", ")}`
        : t.decided_by === "guard"
          ? "evaluated"
          : "skipped (decided earlier)",
    },
  ];

  return (
    <div className={`space-y-4 ${busy ? "opacity-60 transition-opacity" : ""}`}>
      {/* Prompt evaluated */}
      <div className="rounded-lg border border-white/10 bg-[#131312] p-3.5">
        <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
          Evaluated Prompt
        </div>
        <p className="text-sm leading-relaxed text-white">{row.message}</p>
      </div>

      {/* 3-Tier Cascade */}
      <div className="space-y-2">
        {steps.map((s) => (
          <div
            key={s.stage}
            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs transition ${
              s.hit
                ? "border-[#E8A93A]/70 bg-[#E8A93A]/10"
                : "border-white/10 bg-[#131312]"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                style={{
                  backgroundColor: s.hit
                    ? `${HONEY}25`
                    : "rgba(255,255,255,0.05)",
                  color: s.hit ? HONEY : SOC.muted,
                }}
              >
                {s.stage}
              </span>
              <div>
                <div
                  className={
                    s.hit ? "font-semibold text-white" : "text-[#c3c2b7]"
                  }
                >
                  {s.hit ? "▶ " : ""}
                  {s.name}
                </div>
                <div className="text-[11px] text-[#898781]">{s.desc}</div>
              </div>
            </div>
            <span
              className={`font-mono text-xs ${
                s.hit ? "text-[#F2BE5C]" : "text-[#898781]"
              }`}
            >
              {s.detail}
            </span>
          </div>
        ))}
      </div>

      {/* Outcome & Telemetry Grid */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <Field label="Verdict">
          <Verdict v={t.verdict} />
        </Field>
        <Field label="Routed To">
          <RouteBadge route={t.routed_to} />
        </Field>
        <Field label="Threat Score">
          <ThreatScoreBar score={t.threat_score} />
        </Field>
        <Field label="Taxonomy">
          <TaxonomyTag taxonomy={t.matched_taxonomy} />
        </Field>
        <Field label="Sieve Latency">
          <span className="font-mono text-xs tabular-nums text-white">
            {fmtLatency(t.sieve_latency_ms)}
          </span>
        </Field>
        <Field label="Total Latency">
          <span className="font-mono text-xs tabular-nums text-[#c3c2b7]">
            {fmtLatency(t.total_latency_ms)}
          </span>
        </Field>
      </div>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-white/[0.08] bg-[#131312] px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
        {label}
      </div>
      <div className="mt-1">{children}</div>
    </div>
  );
}
