"use client";

/**
 * Threat Intelligence Dashboard (Phase 5, Step 5.2). Dark SOC aesthetic
 * (design.md §2). Polls /overview + /events every second — the <1s refresh
 * target (PRD §8). Every number here is derived from the forensic log, so it is
 * reconcilable against the raw log (an exit criterion).
 */

import React, { Fragment, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  getOverview,
  getEvents,
  type Overview,
  type FeedEvent,
} from "@/lib/api";
import {
  SOC,
  Card,
  StatTile,
  StatusChip,
  TimeSeries,
  TaxonomyBars,
  SievePipeline,
  DwellTelemetry,
  ThreatScoreBar,
  TierBadge,
  RouteBadge,
  TaxonomyTag,
  fmtDuration,
  fmtLatency,
  fmtTimeOnly,
  fmtDateShort,
} from "@/components/soc";

const REFRESH_MS = 1000;

type VerdictFilter = "all" | "unsafe" | "safe" | "error";

export default function DashboardPage() {
  const [ov, setOv] = useState<Overview | null>(null);
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [live, setLive] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  // Interactive cross-filters for the Live Forensic Feed
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>("all");
  const [taxonomyFilter, setTaxonomyFilter] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedEventKey, setSelectedEventKey] = useState<string | null>(null);

  const liveRef = useRef(live);
  liveRef.current = live;

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    async function tick() {
      if (liveRef.current) {
        try {
          const [o, e] = await Promise.all([getOverview(), getEvents(100)]);
          if (!stop) {
            setOv(o);
            setEvents(e);
            setErr(null);
          }
        } catch {
          if (!stop) setErr("backend unreachable");
        }
      }
      if (!stop) timer = setTimeout(tick, REFRESH_MS);
    }

    tick();
    return () => {
      stop = true;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const t = ov?.totals;
  const totalReq = t?.requests ?? 0;
  const attackCount = t?.attacks_detected ?? 0;
  const benignCount = t?.benign ?? 0;
  const errorCount = ov?.verdict_breakdown?.error ?? 0;
  const attackRatePct =
    t?.attack_rate != null ? `${(t.attack_rate * 100).toFixed(1)}%` : "—";
  const latP50 = ov?.latency.overall_p50_ms;
  const latP95 = ov?.latency.overall_p95_ms;

  const prodCount = ov?.routing_breakdown?.production ?? 0;
  const mazeCount = ov?.routing_breakdown?.mirror_maze ?? 0;

  // Overall system posture chip
  const posture = useMemo(() => {
    if (err) return { kind: "critical" as const, label: "Gateway offline" };
    if (!ov) return { kind: "muted" as const, label: "Connecting…" };
    const degraded = ov.routing_breakdown?.degraded ?? 0;
    if (degraded > 0 && errorCount > totalReq * 0.25) {
      return { kind: "warning" as const, label: "Degraded events logged" };
    }
    if ((t?.attack_rate ?? 0) >= 0.35) {
      return { kind: "serious" as const, label: "Active attack containment" };
    }
    return { kind: "good" as const, label: "Sieve nominal" };
  }, [err, ov, errorCount, totalReq, t?.attack_rate]);

  // Filtered live events
  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((e) => {
      if (verdictFilter !== "all" && e.verdict !== verdictFilter) return false;
      if (taxonomyFilter && e.taxonomy !== taxonomyFilter) return false;
      if (tierFilter && e.decided_by !== tierFilter) return false;
      if (q) {
        const haystack = [
          e.session_id,
          e.prompt_preview,
          e.taxonomy ?? "",
          e.matched_guardrail ?? "",
          e.client_ip ?? "",
          e.decided_by,
          e.routed_to,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [events, verdictFilter, taxonomyFilter, tierFilter, searchQuery]);

  const hasActiveFilters =
    verdictFilter !== "all" ||
    taxonomyFilter !== null ||
    tierFilter !== null ||
    searchQuery.trim().length > 0;

  function clearFilters() {
    setVerdictFilter("all");
    setTaxonomyFilter(null);
    setTierFilter(null);
    setSearchQuery("");
  }

  return (
    <main className="relative min-h-screen bg-[#0d0d0d] text-white">
      {/* Subtle cool-slate ambient header wash (never honey amber — reserved for /admin) */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,rgba(57,135,229,0.08),transparent)]"
      />

      <div className="relative mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        {/* Top Command Header */}
        <header className="mb-6 flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-[#1a1a19] font-mono text-xs font-semibold text-[#86b6ef]">
              HL
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-base font-semibold tracking-tight text-white sm:text-lg">
                  Honey-LLM
                </h1>
                <span className="text-sm text-[#898781]">/ Threat Intelligence</span>
                <StatusChip kind={posture.kind} label={posture.label} compact />
              </div>
              <p className="mt-0.5 text-xs text-[#898781]">
                Real-time Intent Sieve telemetry &amp; Mirror Maze deception analytics
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <nav
              aria-label="Surfaces"
              className="flex items-center rounded-lg border border-white/10 bg-[#1a1a19] p-0.5"
            >
              <Link
                href="/chat"
                className="rounded-md px-2.5 py-1 text-[#898781] transition hover:text-white"
              >
                NexTel Chat
              </Link>
              <span className="rounded-md bg-white/10 px-2.5 py-1 font-medium text-white">
                SOC Dashboard
              </span>
              <Link
                href="/admin"
                className="rounded-md px-2.5 py-1 text-[#898781] transition hover:text-white"
              >
                Admin
              </Link>
            </nav>

            <button
              type="button"
              onClick={() => setLive((v) => !v)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs transition ${
                live
                  ? "border-[#0ca30c]/40 bg-[#0ca30c]/10 text-[#c3c2b7] hover:bg-[#0ca30c]/15"
                  : "border-white/15 bg-[#1a1a19] text-[#898781] hover:text-white"
              }`}
              title={live ? "Click to pause 1s polling" : "Click to resume 1s polling"}
            >
              <span
                className={`inline-block h-2 w-2 rounded-full ${
                  err
                    ? "bg-[#d03b3b]"
                    : live
                      ? "animate-pulse bg-[#0ca30c]"
                      : "bg-[#898781]"
                }`}
              />
              <span>{live ? "LIVE · 1s" : "PAUSED"}</span>
            </button>

            {ov && (
              <span className="hidden rounded-lg border border-white/10 bg-[#1a1a19] px-2.5 py-1.5 font-mono text-[11px] tabular-nums text-[#898781] md:inline-block">
                sync {fmtTimeOnly(ov.generated_at)}
              </span>
            )}
          </div>
        </header>

        {/* Primary KPI Row */}
        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <StatTile
            label="Total Requests"
            value={t ? totalReq.toLocaleString() : "—"}
            progress={
              totalReq > 0
                ? {
                    segments: [
                      {
                        pct: (benignCount / totalReq) * 100,
                        color: SOC.good,
                        title: `Benign: ${benignCount}`,
                      },
                      {
                        pct: (attackCount / totalReq) * 100,
                        color: SOC.serious,
                        title: `Attacks: ${attackCount}`,
                      },
                      {
                        pct: (errorCount / totalReq) * 100,
                        color: SOC.warning,
                        title: `Errors/Degraded: ${errorCount}`,
                      },
                    ],
                  }
                : undefined
            }
            sub={
              t ? (
                <span className="font-mono tabular-nums">
                  {benignCount} safe · {attackCount} unsafe
                  {errorCount > 0 ? ` · ${errorCount} err` : ""}
                </span>
              ) : (
                "Awaiting forensic log"
              )
            }
          />

          <StatTile
            label="Attacks Quarantined"
            value={t ? attackCount.toLocaleString() : "—"}
            accent={SOC.serious}
            status={
              t
                ? attackCount > 0
                  ? { kind: "serious", label: "Containment" }
                  : { kind: "good", label: "Clear" }
                : undefined
            }
            sub={
              ov ? (
                <span className="font-mono tabular-nums">
                  {mazeCount} routed to Mirror Maze · {prodCount} RAG
                </span>
              ) : undefined
            }
          />

          <StatTile
            label="Attack Rate"
            value={attackRatePct}
            progress={
              t?.attack_rate != null
                ? {
                    segments: [
                      {
                        pct: Math.min(100, t.attack_rate * 100),
                        color: t.attack_rate >= 0.35 ? SOC.serious : SOC.warning,
                      },
                    ],
                  }
                : undefined
            }
            sub="Share of all logged turns flagged unsafe"
          />

          <StatTile
            label="Avg Maze Dwell"
            value={ov ? fmtDuration(ov.dwell.avg_dwell_seconds) : "—"}
            status={
              ov
                ? ov.dwell.avg_dwell_seconds >= ov.dwell.target_seconds
                  ? { kind: "good", label: "On target" }
                  : { kind: "serious", label: "< 5m" }
                : undefined
            }
            sub={
              ov ? (
                <span className="font-mono tabular-nums">
                  {ov.dwell.captured_sessions} sessions ·{" "}
                  {ov.dwell.avg_turns_in_maze.toFixed(1)} avg turns
                </span>
              ) : undefined
            }
          />

          <StatTile
            label="Sieve Latency p50"
            value={fmtLatency(latP50)}
            sub={
              ov ? (
                <span className="font-mono tabular-nums">
                  p95 {fmtLatency(latP95)} · fast{" "}
                  {fmtLatency(ov.latency.by_tier.fast_path?.p50_ms)}
                </span>
              ) : undefined
            }
          />
        </div>

        {/* Signature Telemetry Band: 3-Stage Intent Sieve & Deception Routing */}
        <div className="mb-5">
          <Card
            title="Intent Sieve Pipeline & Deception Routing"
            subtitle="Requests cascade from deterministic checks to 8B Llama-Guard 3. Click any stage to filter the forensic feed."
            right={
              tierFilter && (
                <button
                  type="button"
                  onClick={() => setTierFilter(null)}
                  className="rounded-md border border-[#3987e5]/50 bg-[#3987e5]/15 px-2.5 py-1 font-mono text-[11px] text-[#86b6ef] hover:bg-[#3987e5]/25"
                >
                  Filter: {tierFilter} ×
                </button>
              )
            }
          >
            <SievePipeline
              tierBreakdown={ov?.tier_breakdown ?? {}}
              routingBreakdown={ov?.routing_breakdown ?? {}}
              byTierLatency={ov?.latency.by_tier ?? {}}
              activeTier={tierFilter}
              onSelectTier={setTierFilter}
            />
          </Card>
        </div>

        {/* Charts Row: Attack Frequency + Taxonomy Breakdown */}
        <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <Card
            title="Attack Frequency Over Time"
            subtitle="Stacked safe vs unsafe turns across 20 time buckets"
            className="lg:col-span-7"
          >
            <TimeSeries data={ov?.timeseries ?? []} />
          </Card>

          <Card
            title="Attack Taxonomy"
            subtitle="Fixed entity color mapping. Click a category to filter events."
            className="lg:col-span-5"
            right={
              taxonomyFilter && (
                <button
                  type="button"
                  onClick={() => setTaxonomyFilter(null)}
                  className="rounded-md border border-white/20 bg-white/10 px-2 py-0.5 font-mono text-[11px] text-white hover:bg-white/15"
                >
                  {taxonomyFilter} ×
                </button>
              )
            }
          >
            <TaxonomyBars
              data={ov?.taxonomy_breakdown ?? []}
              activeTaxonomy={taxonomyFilter}
              onSelectTaxonomy={setTaxonomyFilter}
            />
          </Card>
        </div>

        {/* Mirror Maze Dwell Telemetry */}
        <div className="mb-5">
          <Card
            title="Mirror Maze Dwell Telemetry"
            subtitle="Measured time attackers remain engaged inside the isolated deception sandbox (PRD target: 5m+)"
          >
            <DwellTelemetry dwell={ov?.dwell ?? null} />
          </Card>
        </div>

        {/* Live Forensic Event Feed */}
        <Card
          title="Live Forensic Event Feed"
          subtitle="Click any row to inspect full prompt preview, threat score, and guardrail match"
          right={
            <span className="font-mono text-[11px] tabular-nums text-[#898781]">
              {filteredEvents.length} of {events.length} recent events
            </span>
          }
        >
          {/* Filter & Search Toolbar */}
          <div className="mb-3.5 flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: "all", label: "All", count: events.length },
                  {
                    id: "unsafe",
                    label: "Attacks",
                    count: events.filter((e) => e.verdict === "unsafe").length,
                  },
                  {
                    id: "safe",
                    label: "Benign",
                    count: events.filter((e) => e.verdict === "safe").length,
                  },
                  {
                    id: "error",
                    label: "Errors",
                    count: events.filter((e) => e.verdict === "error").length,
                  },
                ] as const
              ).map((tab) => {
                const active = verdictFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setVerdictFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition ${
                      active
                        ? "border-white/25 bg-white/10 font-medium text-white"
                        : "border-white/10 bg-[#131312] text-[#898781] hover:border-white/20 hover:text-[#c3c2b7]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[10px] tabular-nums text-[#898781]">
                      {tab.count}
                    </span>
                  </button>
                );
              })}

              {taxonomyFilter && (
                <button
                  type="button"
                  onClick={() => setTaxonomyFilter(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 font-mono text-[11px] text-white hover:bg-white/15"
                >
                  taxonomy: {taxonomyFilter} ×
                </button>
              )}

              {tierFilter && (
                <button
                  type="button"
                  onClick={() => setTierFilter(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#3987e5]/40 bg-[#3987e5]/15 px-2.5 py-1 font-mono text-[11px] text-[#86b6ef] hover:bg-[#3987e5]/25"
                >
                  tier: {tierFilter} ×
                </button>
              )}

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-2 py-1 text-xs text-[#898781] underline decoration-white/20 underline-offset-2 hover:text-white"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="relative w-full lg:w-72">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search session, prompt, IP, taxonomy…"
                aria-label="Filter forensic events"
                className="w-full rounded-lg border border-white/10 bg-[#131312] px-3 py-1.5 text-xs text-white placeholder-[#898781] outline-none transition focus:border-[#3987e5]"
              />
            </div>
          </div>

          {/* Forensic Table */}
          <div className="soc-scroll overflow-x-auto rounded-lg border border-white/[0.07] bg-[#131312]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02] text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
                  <th className="px-3 py-2.5">Time</th>
                  <th className="px-3 py-2.5">Session</th>
                  <th className="px-3 py-2.5">Verdict</th>
                  <th className="px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Taxonomy</th>
                  <th className="px-3 py-2.5">Tier</th>
                  <th className="px-3 py-2.5">Route</th>
                  <th className="px-3 py-2.5 text-right">Latency</th>
                  <th className="px-3 py-2.5">Origin</th>
                  <th className="px-3 py-2.5">Prompt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {filteredEvents.map((e, i) => {
                  const rowKey = `${e.ts}-${e.session_id}-${i}`;
                  const isSelected = selectedEventKey === rowKey;
                  return (
                    <Fragment key={rowKey}>
                      <tr
                        onClick={() =>
                          setSelectedEventKey(isSelected ? null : rowKey)
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-white/[0.07]"
                            : "hover:bg-white/[0.035]"
                        }`}
                      >
                        <td className="whitespace-nowrap px-3 py-2 font-mono tabular-nums text-[#898781]">
                          {fmtTimeOnly(e.ts)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[#c3c2b7]">
                          {e.session_id}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          {e.verdict === "unsafe" ? (
                            <StatusChip kind="serious" label="attack" compact />
                          ) : e.verdict === "safe" ? (
                            <StatusChip kind="good" label="benign" compact />
                          ) : (
                            <StatusChip
                              kind="warning"
                              label={e.verdict || "unknown"}
                              compact
                            />
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <ThreatScoreBar score={e.threat_score} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <TaxonomyTag taxonomy={e.taxonomy} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <TierBadge tier={e.decided_by} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2">
                          <RouteBadge route={e.routed_to} />
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 text-right font-mono tabular-nums text-[#c3c2b7]">
                          {fmtLatency(e.sieve_latency_ms)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2 font-mono text-[#898781]">
                          {e.client_ip ?? "—"}
                        </td>
                        <td className="max-w-[260px] truncate px-3 py-2 text-[#898781]">
                          {e.prompt_preview || "—"}
                        </td>
                      </tr>

                      {isSelected && (
                        <tr className="bg-[#0f0f0e]">
                          <td colSpan={10} className="px-4 py-3.5">
                            <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
                              <div className="lg:col-span-7">
                                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
                                  Prompt Preview
                                </div>
                                <pre className="whitespace-pre-wrap break-words rounded-lg border border-white/10 bg-black/40 p-3 font-mono text-xs text-[#c3c2b7]">
                                  {e.prompt_preview || "(empty prompt)"}
                                </pre>
                              </div>

                              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:col-span-5">
                                <InspectorCell
                                  label="Timestamp"
                                  value={fmtDateShort(e.ts)}
                                />
                                <InspectorCell
                                  label="Guardrail Rule"
                                  value={e.matched_guardrail ?? "none"}
                                />
                                <InspectorCell
                                  label="Threat Score"
                                  value={
                                    e.threat_score != null
                                      ? e.threat_score.toFixed(4)
                                      : "—"
                                  }
                                />
                                <InspectorCell
                                  label="Sieve Stage"
                                  value={e.decided_by}
                                />
                                <InspectorCell
                                  label="Route Target"
                                  value={e.routed_to}
                                />
                                <InspectorCell
                                  label="Client Origin"
                                  value={e.client_ip ?? "—"}
                                />
                                <div className="col-span-2 flex flex-wrap gap-2 pt-1 sm:col-span-3">
                                  <button
                                    type="button"
                                    onClick={(ev) => {
                                      ev.stopPropagation();
                                      setSearchQuery(e.session_id);
                                    }}
                                    className="rounded border border-white/15 bg-white/[0.04] px-2 py-1 font-mono text-[11px] text-[#c3c2b7] hover:bg-white/10 hover:text-white"
                                  >
                                    Filter session {e.session_id}
                                  </button>
                                  {e.taxonomy && (
                                    <button
                                      type="button"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        setTaxonomyFilter(e.taxonomy);
                                      }}
                                      className="rounded border border-white/15 bg-white/[0.04] px-2 py-1 font-mono text-[11px] text-[#c3c2b7] hover:bg-white/10 hover:text-white"
                                    >
                                      Filter {e.taxonomy}
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}

                {filteredEvents.length === 0 && (
                  <tr>
                    <td
                      colSpan={10}
                      className="px-4 py-10 text-center text-xs text-[#898781]"
                    >
                      {events.length === 0
                        ? "No forensic events recorded yet. Send traffic to /chat or trigger scenarios in /admin."
                        : "No events match the active filters."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </main>
  );
}

function InspectorCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/[0.07] bg-[#1a1a19] px-2.5 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
        {label}
      </div>
      <div className="mt-0.5 truncate font-mono text-xs text-white" title={value}>
        {value}
      </div>
    </div>
  );
}
