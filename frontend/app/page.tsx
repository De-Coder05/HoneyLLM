"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { getOverview, type Overview } from "@/lib/api";
import { CyberBackdrop } from "@/components/cyber-backdrop";
import { LandingSimulator } from "@/components/landing-simulator";
import { StatusChip, fmtDuration, fmtLatency } from "@/components/soc";

const HOW_IT_WORKS = [
  {
    step: "01",
    title: "Spot the Trick",
    accent: "#86b6ef",
    line: "Scans every chat message, including coded or disguised prompts, before it touches real company data.",
  },
  {
    step: "02",
    title: "Silent Switch",
    accent: "#3987e5",
    line: "Instead of showing an error, Honey-LLM quietly swaps the hacker onto a fake bot with no warning.",
  },
  {
    step: "03",
    title: "Waste Their Time",
    accent: "#ec835a",
    line: "A decoy persona ('Sarah') feeds realistic fake IPs and passwords inside a locked sandbox.",
  },
  {
    step: "04",
    title: "Auto-Immunize",
    accent: "#0ca30c",
    line: "Studies the attack and deploys a new security rule automatically in seconds, with no human needed.",
  },
];

const BENCHMARKS = [
  {
    metric: "98.3%",
    label: "Attacks Caught",
    sub: "Tested on 60 disguised jailbreaks; 0 reached real data",
    color: "#86b6ef",
  },
  {
    metric: "0.0%",
    label: "False Alarms",
    sub: "Normal customer questions never get blocked",
    color: "#0ca30c",
  },
  {
    metric: "13 / 13",
    label: "Sandbox Locks Passed",
    sub: "Zero verified escapes to internet or host DB",
    color: "#3987e5",
  },
  {
    metric: "10.4 s",
    label: "Auto-Patch Speed",
    sub: "From catching a new trick to blocking it everywhere",
    color: "#ec835a",
  },
];

const SURFACES = [
  {
    href: "/chat",
    title: "1. Try the NexTel Chatbot",
    desc: "Ask normal telecom questions or try tricking the bot, and see how it behaves identically on the surface.",
    cta: "Launch Chatbot",
    status: { kind: "good" as const, label: "Customer View" },
    primary: true,
  },
  {
    href: "/dashboard",
    title: "2. Security Dashboard (SOC)",
    desc: "Watch live attacks get caught, see attack types, and track how long hackers stay trapped in the decoy.",
    cta: "Open Dashboard",
    status: { kind: "serious" as const, label: "Analyst View" },
    primary: false,
  },
  {
    href: "/admin",
    title: "3. Panel Demo Controls",
    desc: "One-click preset benign and hacker prompts with a live step-by-step trace of our 3-tier security gate.",
    cta: "Open Admin Panel",
    status: { kind: "warning" as const, label: "Presenter View" },
    primary: false,
  },
];

export default function Home() {
  const [ov, setOv] = useState<Overview | null>(null);

  useEffect(() => {
    let cancelled = false;
    getOverview()
      .then((data) => {
        if (!cancelled) setOv(data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="relative min-h-screen bg-[#0d0d0d] text-white">
      {/* Minimalist Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0d0d0d]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#3987e5]/40 bg-[#1a1a19] font-mono text-xs font-semibold text-[#86b6ef]">
              HL
            </div>
            <span className="text-sm font-semibold tracking-tight text-white sm:text-base">
              Honey-LLM
            </span>
          </div>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 text-xs font-medium text-[#898781] md:flex"
          >
            <a href="#problem" className="transition hover:text-white">
              Why Honey-LLM
            </a>
            <Link href="/dashboard" className="transition hover:text-white">
              Security Dashboard
            </Link>
            <Link href="/admin" className="transition hover:text-white">
              Demo Controls
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            {ov && (
              <span className="hidden items-center gap-1.5 rounded-lg border border-[#0ca30c]/35 bg-[#0ca30c]/10 px-2.5 py-1 font-mono text-[11px] text-[#c3c2b7] lg:inline-flex">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0ca30c]" />
                {ov.totals.requests} chats protected
              </span>
            )}
            <Link
              href="/chat"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#3987e5] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#5298ec]"
            >
              <span>Open Chatbot</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </header>

      {/* OPENING VIEWPORT: Dominant Honey-LLM Title + Plain-English Hook + Cybersecurity Backdrop */}
      <section className="relative flex min-h-[calc(100vh-61px)] flex-col items-center justify-center overflow-hidden px-4 py-16 text-center sm:px-6">
        <CyberBackdrop />

        <div className="relative z-10 mx-auto max-w-5xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#3987e5]/35 bg-[#131312]/90 px-3.5 py-1 font-mono text-[11px] font-medium tracking-[0.14em] text-[#86b6ef] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#0ca30c]" />
            SELF-DEFENDING AI SECURITY
          </div>

          <h1 className="text-6xl font-extrabold leading-none tracking-[-0.045em] text-white sm:text-8xl lg:text-[6.75rem]">
            <span className="bg-gradient-to-b from-white via-white to-[#86b6ef] bg-clip-text text-transparent">
              Honey-LLM
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-lg font-medium text-[#e5e4dc] sm:text-2xl">
            Stop hackers from tricking AI chatbots by trapping them in a fake one.
          </p>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#898781] sm:text-base">
            Instead of just blocking bad prompts, Honey-LLM quietly sends attackers
            into a realistic decoy, studies their tricks, and upgrades its own
            defenses automatically.
          </p>

          {/* Clear Chatbot Gateway CTA */}
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/chat"
              className="group inline-flex items-center gap-3 rounded-xl bg-[#3987e5] px-7 py-4 text-base font-semibold text-white shadow-[0_0_48px_rgba(57,135,229,0.45)] transition hover:bg-[#4e97eb]"
            >
              <span>Launch NexTel Chatbot</span>
              <span
                aria-hidden
                className="transition-transform group-hover:translate-x-1"
              >
                →
              </span>
            </Link>

            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#1a1a19]/90 px-6 py-4 text-sm font-medium text-white backdrop-blur-sm transition hover:border-white/30 hover:bg-[#222220]"
            >
              <span>Security Dashboard</span>
            </Link>
          </div>
        </div>

        {/* Bottom scroll cue */}
        <a
          href="#problem"
          className="absolute bottom-7 z-10 inline-flex flex-col items-center gap-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#898781] transition hover:text-[#86b6ef]"
        >
          <span>How It Works</span>
          <span aria-hidden>↓</span>
        </a>
      </section>

      {/* BELOW THE FOLD */}
      <main
        id="problem"
        className="relative mx-auto max-w-7xl scroll-mt-16 px-4 pb-20 pt-14 sm:px-6 lg:px-8"
      >
        {/* The Problem & Our Fix — Plain-English Hook */}
        <section className="mb-14 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-[#ec835a]/25 bg-[#1a1a19] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#ec835a]">
                THE PROBLEM
              </span>
              <StatusChip kind="serious" label="Why simple blocking fails" compact />
            </div>
            <h2 className="text-xl font-semibold text-white sm:text-2xl">
              AI chatbots can be social-engineered into leaking secrets.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#c3c2b7]">
              Companies rely on AI assistants for customer support, but attackers
              use clever wording, fake authority, or encoded text to trick them
              into exposing internal data. When a normal firewall simply prints{" "}
              <span className="font-mono text-white">&ldquo;Access Denied&rdquo;</span>,
              the attacker learns what failed and rewords the attack in seconds.
            </p>
          </div>

          <div className="rounded-2xl border border-[#0ca30c]/25 bg-[#1a1a19] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#0ca30c]">
                WHAT WE BUILT
              </span>
              <StatusChip kind="good" label="Deception + Auto-Defense" compact />
            </div>
            <h2 className="text-xl font-semibold text-white sm:text-2xl">
              A live telecom chatbot protected by a decoy trap.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#c3c2b7]">
              We built <span className="font-medium text-white">NexTel Assistant</span>,
              a simulated telecom support bot. Real customers get fast, helpful
              answers about phone plans and billing. Attackers are silently sent
              to a fake AI filled with harmless bait, keeping them busy while
              Honey-LLM turns their attack into a permanent security rule.
            </p>
          </div>
        </section>

        {/* Interactive Flow Diagram */}
        <section className="mb-14">
          <LandingSimulator />
        </section>

        {/* How It Works in 4 Steps */}
        <section className="mb-14">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86b6ef]">
                HOW IT WORKS
              </span>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
                Four automatic steps from attack to immunity
              </h2>
            </div>
            <span className="text-xs text-[#898781]">
              100% local AI models (Ollama + Docker) with zero external API calls
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS.map((stage) => (
              <div
                key={stage.step}
                className="rounded-xl border border-white/10 bg-[#1a1a19] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-white">
                    {stage.title}
                  </span>
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: stage.accent }}
                  >
                    {stage.step}
                  </span>
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-[#c3c2b7]">
                  {stage.line}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Live Activity + Proven Results */}
        <section className="mb-14 rounded-2xl border border-white/10 bg-[#1a1a19] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86b6ef]">
                LIVE SYSTEM &amp; PROVEN RESULTS
              </span>
              <h2 className="mt-1 text-xl font-semibold text-white">
                Real-time gateway telemetry &amp; security audit benchmarks
              </h2>
            </div>
            <span className="font-mono text-[11px] text-[#898781]">
              {ov
                ? `${ov.totals.requests} live requests · ${ov.totals.attacks_detected} trapped · ${fmtLatency(ov.latency.overall_p50_ms)} median check · ${fmtDuration(ov.dwell.avg_dwell_seconds)} avg trap time`
                : "Live telemetry synced"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {BENCHMARKS.map((b) => (
              <div
                key={b.label}
                className="rounded-xl border border-white/[0.07] bg-[#131312] p-4"
              >
                <div
                  className="font-mono text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl"
                  style={{ color: b.color }}
                >
                  {b.metric}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-white">
                  {b.label}
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-[#898781]">
                  {b.sub}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Three Surfaces */}
        <section>
          <div className="mb-5">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#86b6ef]">
              EXPLORE THE DEMO
            </span>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white">
              Three live interfaces in one system
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {SURFACES.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex flex-col justify-between rounded-xl border p-5 transition-all ${
                  item.primary
                    ? "border-[#3987e5]/50 bg-[#162233]/60 hover:border-[#3987e5]"
                    : "border-white/10 bg-[#1a1a19] hover:border-white/25"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-white">
                      {item.title}
                    </h3>
                    <StatusChip
                      kind={item.status.kind}
                      label={item.status.label}
                      compact
                    />
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#c3c2b7]">
                    {item.desc}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#86b6ef]">
                  <span>{item.cta}</span>
                  <span
                    aria-hidden
                    className="transition-transform group-hover:translate-x-1"
                  >
                    →
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Minimal Footer */}
        <footer className="mt-16 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#898781] sm:flex-row sm:items-center">
          <span className="font-mono">
            Honey-LLM Capstone · FastAPI · Next.js · Ollama · NeMo Guardrails · Docker · PyRIT
          </span>
          <span>All NexTel plans and internal bait secrets are synthetic.</span>
        </footer>
      </main>
    </div>
  );
}
