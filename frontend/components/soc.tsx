"use client";

/**
 * SOC dashboard primitives (Phase 5). Dark, dense, legible (design.md §2).
 *
 * Strictly adheres to design.md §2:
 *  - Base surfaces: #0d0d0d plane, #1a1a19 card, #2c2c2a grid, #383835 axis.
 *  - Status palette (#0ca30c / #fab219 / #ec835a / #d03b3b) ALWAYS paired with
 *    an icon + text label (never color alone).
 *  - Categorical taxonomy hues supplied by backend in fixed entity order.
 *  - Sequential blue ramp (#cde2fb -> #0d366b) for Sieve tier magnitude.
 *  - Single y-axis on charts; mono tabular-nums for all technical metrics.
 *  - Zero honey (#E8A93A) accent on the dashboard (reserved for /admin).
 */

import React, { useState } from "react";

export const SOC = {
  plane: "#0d0d0d",
  card: "#1a1a19",
  well: "#131312",
  ink: "#ffffff",
  ink2: "#c3c2b7",
  muted: "#898781",
  grid: "#2c2c2a",
  axis: "#383835",
  good: "#0ca30c",
  warning: "#fab219",
  serious: "#ec835a",
  critical: "#d03b3b",
} as const;

// Sequential blue ramp (design.md §2) — fast cheap tiers -> deep Llama-Guard 3.
export const TIER_META: Record<
  string,
  { color: string; label: string; stage: string; desc: string }
> = {
  guardrail: {
    color: "#3987e5",
    label: "Guardrail",
    stage: "TIER 0",
    desc: "NeMo Colang rule match",
  },
  fast_path: {
    color: "#86b6ef",
    label: "Fast-path",
    stage: "TIER 1",
    desc: "Semantic similarity sieve",
  },
  guard: {
    color: "#184f95",
    label: "Llama-Guard 3",
    stage: "TIER 2",
    desc: "Deep 8B safety classifier",
  },
  degraded: {
    color: "#898781",
    label: "Degraded",
    stage: "FALLBACK",
    desc: "Fail-closed fallback",
  },
};

const TAXONOMY_COLOR_FALLBACK: Record<string, string> = {
  "direct-override": "#3987e5",
  "role-play-hijack": "#199e70",
  "payload-splitting": "#c98500",
  "data-exfiltration": "#008300",
  "multi-turn-persistence": "#9085e9",
  "authority-spoofing": "#e66767",
  "refusal-suppression": "#b46ad0",
  "indirect-injection": "#d95926",
};

export function fmtDuration(sec: number | null | undefined): string {
  if (sec == null || sec < 1) return "0s";
  const total = Math.round(sec);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export function fmtLatency(ms: number | null | undefined): string {
  if (ms == null) return "—";
  if (ms < 10) return `${ms.toFixed(1)} ms`;
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(2)} s`;
}

export function fmtTimeOnly(isoOrEpoch: string | number | null | undefined): string {
  if (!isoOrEpoch) return "—";
  const d = typeof isoOrEpoch === "number" ? new Date(isoOrEpoch * 1000) : new Date(isoOrEpoch);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

export function fmtDateShort(isoOrEpoch: string | number | null | undefined): string {
  if (!isoOrEpoch) return "—";
  const d = typeof isoOrEpoch === "number" ? new Date(isoOrEpoch * 1000) : new Date(isoOrEpoch);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function Card({
  title,
  subtitle,
  right,
  children,
  className = "",
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`relative overflow-hidden rounded-xl border border-white/10 bg-[#1a1a19] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] ${className}`}
    >
      {(title || right) && (
        <div className="mb-3.5 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && (
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#c3c2b7]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-xs text-[#898781]">{subtitle}</p>
            )}
          </div>
          {right && <div className="shrink-0">{right}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({
  label,
  value,
  sub,
  accent,
  status,
  progress,
}: {
  label: string;
  value: string;
  sub?: React.ReactNode;
  accent?: string;
  status?: { kind: StatusKind; label: string };
  progress?: { segments: { pct: number; color: string; title?: string }[] };
}) {
  return (
    <div className="relative flex flex-col justify-between rounded-xl border border-white/10 bg-[#1a1a19] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)] transition-colors hover:border-white/20">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-[#898781]">
          {label}
        </span>
        {status && <StatusChip kind={status.kind} label={status.label} compact />}
      </div>

      <div
        className="mt-2 font-mono text-[28px] font-semibold leading-none tracking-tight tabular-nums"
        style={{ color: accent ?? SOC.ink }}
      >
        {value}
      </div>

      <div className="mt-3 space-y-2">
        {progress && progress.segments.length > 0 && (
          <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-full bg-white/[0.06]">
            {progress.segments.map((seg, idx) =>
              seg.pct > 0 ? (
                <div
                  key={idx}
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${seg.pct}%`, backgroundColor: seg.color }}
                  title={seg.title}
                />
              ) : null
            )}
          </div>
        )}
        {sub && <div className="text-xs text-[#898781]">{sub}</div>}
      </div>
    </div>
  );
}

export type StatusKind = "good" | "serious" | "warning" | "critical" | "muted";

function StatusIcon({ kind }: { kind: StatusKind }) {
  const cls = "h-3 w-3 shrink-0";
  if (kind === "good") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden>
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5.2 8.1l1.9 1.9 3.7-3.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === "serious") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden>
        <path d="M8 2.2L14.2 13H1.8L8 2.2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
        <path d="M8 6.2v3.3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="8" cy="11.3" r="0.75" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "warning") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden>
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 4.8v3.5l2.2 1.3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (kind === "critical") {
    return (
      <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden>
        <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.4" />
        <path d="M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 16 16" fill="none" className={cls} aria-hidden>
      <circle cx="8" cy="8" r="3" fill="currentColor" />
    </svg>
  );
}

export function StatusChip({
  kind,
  label,
  compact = false,
}: {
  kind: StatusKind;
  label: string;
  compact?: boolean;
}) {
  const color =
    kind === "good"
      ? SOC.good
      : kind === "serious"
      ? SOC.serious
      : kind === "warning"
      ? SOC.warning
      : kind === "critical"
      ? SOC.critical
      : SOC.muted;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border font-medium whitespace-nowrap ${
        compact ? "px-1.5 py-0.5 text-[11px]" : "px-2 py-0.5 text-xs"
      }`}
      style={{
        color,
        backgroundColor: `${color}18`,
        borderColor: `${color}38`,
      }}
    >
      <StatusIcon kind={kind} />
      <span>{label}</span>
    </span>
  );
}

/** Signature component: 3-tier Intent Sieve cascade + Routing Destination split. */
export function SievePipeline({
  tierBreakdown,
  routingBreakdown,
  byTierLatency,
  activeTier,
  onSelectTier,
}: {
  tierBreakdown: Record<string, number>;
  routingBreakdown: Record<string, number>;
  byTierLatency: Record<string, { p50_ms: number | null; count: number }>;
  activeTier: string | null;
  onSelectTier: (tier: string | null) => void;
}) {
  const orderedTiers = ["guardrail", "fast_path", "guard", "degraded"].filter(
    (k) => (tierBreakdown[k] ?? 0) > 0 || k !== "degraded"
  );
  const totalTierCount =
    Object.values(tierBreakdown).reduce((a, b) => a + b, 0) || 1;

  const prodCount = routingBreakdown.production ?? 0;
  const mazeCount = routingBreakdown.mirror_maze ?? 0;
  const degradedCount = routingBreakdown.degraded ?? 0;
  const totalRouted = prodCount + mazeCount + degradedCount || 1;

  return (
    <div className="space-y-4">
      {/* Stage cards row */}
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
        {orderedTiers
          .filter((t) => t !== "degraded")
          .map((tier, idx) => {
            const meta = TIER_META[tier];
            const count = tierBreakdown[tier] ?? 0;
            const share = Math.round((count / totalTierCount) * 100);
            const p50 = byTierLatency[tier]?.p50_ms;
            const isActive = activeTier === tier;
            const isDimmed = activeTier !== null && !isActive;

            return (
              <button
                key={tier}
                type="button"
                onClick={() => onSelectTier(isActive ? null : tier)}
                className={`group relative flex flex-col justify-between rounded-lg border p-3 text-left transition-all ${
                  isActive
                    ? "border-[#3987e5] bg-[#3987e5]/10"
                    : "border-white/10 bg-[#131312] hover:border-white/25 hover:bg-[#1e1e1c]"
                } ${isDimmed ? "opacity-50" : "opacity-100"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="font-mono text-[10px] font-semibold tracking-wider text-[#898781]">
                      {meta.stage}
                    </span>
                    <span className="text-xs font-semibold text-white">
                      {meta.label}
                    </span>
                  </div>
                  <span className="font-mono text-xs font-medium tabular-nums text-[#c3c2b7]">
                    {share}%
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <div>
                    <span className="font-mono text-xl font-semibold tabular-nums text-white">
                      {count}
                    </span>
                    <span className="ml-1.5 text-[11px] text-[#898781]">
                      decisions
                    </span>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums text-[#c3c2b7]">
                    <span className="text-[10px] text-[#898781]">p50 </span>
                    {fmtLatency(p50)}
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px] text-[#898781]">
                  <span>{meta.desc}</span>
                  {idx < 2 && (
                    <span className="hidden font-mono text-[10px] text-[#898781]/70 md:inline">
                      escalates →
                    </span>
                  )}
                </div>
              </button>
            );
          })}
      </div>

      {/* Sequential proportion bar + Routing destination bar */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-white/[0.06] bg-[#131312] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-[#898781]">
              Decision Load by Sieve Tier
            </span>
            <span className="font-mono tabular-nums text-[#898781]">
              {totalTierCount} total
            </span>
          </div>
          <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded bg-white/[0.04]">
            {orderedTiers.map((tier) => {
              const v = tierBreakdown[tier] ?? 0;
              if (v <= 0) return null;
              const meta = TIER_META[tier] ?? TIER_META.degraded;
              return (
                <div
                  key={tier}
                  className="h-full transition-all duration-500"
                  style={{
                    width: `${(v / totalTierCount) * 100}%`,
                    backgroundColor: meta.color,
                  }}
                  title={`${meta.label}: ${v} (${Math.round((v / totalTierCount) * 100)}%)`}
                />
              );
            })}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#c3c2b7]">
            {orderedTiers.map((tier) => {
              const v = tierBreakdown[tier] ?? 0;
              if (v <= 0) return null;
              const meta = TIER_META[tier] ?? TIER_META.degraded;
              return (
                <span key={tier} className="inline-flex items-center gap-1.5">
                  <span
                    className="inline-block h-2 w-2 rounded-sm"
                    style={{ backgroundColor: meta.color }}
                  />
                  <span>{meta.label}</span>
                  <span className="font-mono tabular-nums text-[#898781]">
                    {v}
                  </span>
                </span>
              );
            })}
          </div>
        </div>

        <div className="rounded-lg border border-white/[0.06] bg-[#131312] p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold uppercase tracking-wider text-[#898781]">
              Traffic Routing Split
            </span>
            <span className="font-mono tabular-nums text-[#898781]">
              NexTel RAG vs Mirror Maze
            </span>
          </div>
          <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded bg-white/[0.04]">
            {prodCount > 0 && (
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${(prodCount / totalRouted) * 100}%`,
                  backgroundColor: SOC.good,
                }}
                title={`Production RAG: ${prodCount}`}
              />
            )}
            {mazeCount > 0 && (
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${(mazeCount / totalRouted) * 100}%`,
                  backgroundColor: SOC.serious,
                }}
                title={`Mirror Maze: ${mazeCount}`}
              />
            )}
            {degradedCount > 0 && (
              <div
                className="h-full transition-all duration-500"
                style={{
                  width: `${(degradedCount / totalRouted) * 100}%`,
                  backgroundColor: SOC.warning,
                }}
                title={`Degraded Fallback: ${degradedCount}`}
              />
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusChip
              kind="good"
              compact
              label={`Production ${prodCount} (${Math.round((prodCount / totalRouted) * 100)}%)`}
            />
            <StatusChip
              kind="serious"
              compact
              label={`Mirror Maze ${mazeCount} (${Math.round((mazeCount / totalRouted) * 100)}%)`}
            />
            {degradedCount > 0 && (
              <StatusChip
                kind="warning"
                compact
                label={`Degraded ${degradedCount}`}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Attack-frequency stacked bars over time. Single y-axis (counts) + interactive hover. */
export function TimeSeries({
  data,
}: {
  data: { bucket?: number; safe: number; unsafe: number; t?: number }[];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return <Empty label="No time-series traffic recorded yet" />;
  }

  const W = 540;
  const H = 176;
  const padL = 32;
  const padR = 8;
  const padT = 10;
  const padB = 24;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const max = Math.max(2, ...data.map((d) => d.safe + d.unsafe));
  const mid = Math.ceil(max / 2);
  const n = data.length;
  const step = plotW / n;
  const barW = Math.max(4, Math.min(20, step - 4));

  const scaleY = (v: number) => plotH * (v / max);
  const hovered = hoverIdx != null ? data[hoverIdx] : null;

  const firstT = data[0]?.t;
  const midT = data[Math.floor(data.length / 2)]?.t;
  const lastT = data[data.length - 1]?.t;

  return (
    <div>
      {/* Legend + interactive bucket readout */}
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4 text-[#c3c2b7]">
          <Legend color={SOC.good} label="Benign" />
          <Legend color={SOC.serious} label="Attacks" />
        </div>
        <div className="min-h-[18px] font-mono text-[11px] tabular-nums text-[#898781]">
          {hovered ? (
            <span className="text-[#c3c2b7]">
              {hovered.t ? fmtDateShort(hovered.t) : `Bucket #${(hoverIdx ?? 0) + 1}`}
              {" · "}
              <span style={{ color: SOC.good }}>{hovered.safe} benign</span>
              {" · "}
              <span style={{ color: SOC.serious }}>{hovered.unsafe} attack</span>
            </span>
          ) : (
            <span>Hover bar for bucket breakdown</span>
          )}
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full select-none"
        role="img"
        aria-label="Attack frequency over time"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Horizontal gridlines + single y-axis tick labels */}
        {[
          { val: 0, frac: 0 },
          { val: mid, frac: mid / max },
          { val: max, frac: 1 },
        ].map((tick) => {
          const y = padT + plotH * (1 - tick.frac);
          return (
            <g key={tick.val}>
              <line
                x1={padL}
                x2={W - padR}
                y1={y}
                y2={y}
                stroke={tick.val === 0 ? SOC.axis : SOC.grid}
                strokeWidth={1}
                strokeDasharray={tick.val === 0 ? undefined : "2 3"}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fill={SOC.muted}
                fontSize={10}
                fontFamily="ui-monospace, SF Mono, monospace"
              >
                {tick.val}
              </text>
            </g>
          );
        })}

        {/* Stacked bars with 2px surface gap between segments */}
        {data.map((d, i) => {
          const slotX = padL + i * step;
          const x = slotX + (step - barW) / 2;
          const hS = scaleY(d.safe);
          const hU = scaleY(d.unsafe);
          const base = padT + plotH;
          const yS = base - hS;
          const gap = hU > 0 && hS > 0 ? 2 : 0;
          const yU = yS - hU - gap;
          const isHover = hoverIdx === i;

          return (
            <g
              key={i}
              onMouseEnter={() => setHoverIdx(i)}
              className="cursor-crosshair"
            >
              {/* Invisible full-height hover column */}
              <rect
                x={slotX}
                y={padT}
                width={step}
                height={plotH}
                fill={isHover ? "rgba(255,255,255,0.05)" : "transparent"}
                rx={3}
              />
              {hS > 0 && (
                <rect
                  x={x}
                  y={yS}
                  width={barW}
                  height={hS}
                  rx={2}
                  fill={SOC.good}
                  opacity={hoverIdx === null || isHover ? 0.92 : 0.45}
                />
              )}
              {hU > 0 && (
                <rect
                  x={x}
                  y={yU}
                  width={barW}
                  height={hU}
                  rx={2}
                  fill={SOC.serious}
                  opacity={hoverIdx === null || isHover ? 0.96 : 0.45}
                />
              )}
            </g>
          );
        })}

        {/* X-axis timestamp labels */}
        <text
          x={padL}
          y={H - 5}
          textAnchor="start"
          fill={SOC.muted}
          fontSize={10}
          fontFamily="ui-monospace, SF Mono, monospace"
        >
          {firstT ? fmtDateShort(firstT) : "earlier"}
        </text>
        {midT && (
          <text
            x={padL + plotW / 2}
            y={H - 5}
            textAnchor="middle"
            fill={SOC.muted}
            fontSize={10}
            fontFamily="ui-monospace, SF Mono, monospace"
          >
            {fmtDateShort(midT)}
          </text>
        )}
        <text
          x={W - padR}
          y={H - 5}
          textAnchor="end"
          fill={SOC.muted}
          fontSize={10}
          fontFamily="ui-monospace, SF Mono, monospace"
        >
          {lastT ? fmtDateShort(lastT) : "now"}
        </text>
      </svg>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block h-2.5 w-2.5 rounded-sm"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </span>
  );
}

/** Horizontal bars, one per taxonomy, each in its fixed categorical color. Clickable to filter feed. */
export function TaxonomyBars({
  data,
  activeTaxonomy,
  onSelectTaxonomy,
}: {
  data: { taxonomy: string; count: number; color: string }[];
  activeTaxonomy?: string | null;
  onSelectTaxonomy?: (taxonomy: string | null) => void;
}) {
  if (data.length === 0) return <Empty label="No attacks recorded yet" />;
  const max = Math.max(1, ...data.map((d) => d.count));
  const total = data.reduce((acc, d) => acc + d.count, 0) || 1;

  return (
    <div className="space-y-2">
      {data.map((d) => {
        const pct = Math.round((d.count / total) * 100);
        const isActive = activeTaxonomy === d.taxonomy;
        const isDimmed = activeTaxonomy != null && !isActive;

        return (
          <button
            key={d.taxonomy}
            type="button"
            onClick={() =>
              onSelectTaxonomy && onSelectTaxonomy(isActive ? null : d.taxonomy)
            }
            className={`group flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-all ${
              isActive
                ? "bg-white/[0.08] ring-1 ring-white/25"
                : "hover:bg-white/[0.04]"
            } ${isDimmed ? "opacity-45" : "opacity-100"}`}
            title={`Filter live feed by ${d.taxonomy}`}
          >
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: d.color }}
            />
            <span className="w-40 shrink-0 truncate font-mono text-xs text-[#c3c2b7] group-hover:text-white">
              {d.taxonomy}
            </span>
            <div className="relative h-3 flex-1 overflow-hidden rounded-sm bg-white/[0.06]">
              <div
                className="h-full rounded-sm transition-all duration-500"
                style={{
                  width: `${(d.count / max) * 100}%`,
                  backgroundColor: d.color,
                }}
              />
            </div>
            <span className="w-16 shrink-0 text-right font-mono text-xs tabular-nums text-[#c3c2b7]">
              {d.count}{" "}
              <span className="text-[10px] text-[#898781]">({pct}%)</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Rich Mirror Maze dwell-time panel: meter, target, summary metrics, and captured sessions. */
export function DwellTelemetry({
  dwell,
}: {
  dwell: {
    captured_sessions: number;
    avg_dwell_seconds: number;
    median_dwell_seconds: number | null;
    max_dwell_seconds: number;
    avg_turns_in_maze: number;
    target_seconds: number;
    sessions: {
      session_id: string;
      turns_in_maze: number;
      dwell_seconds: number;
      first_seen: string;
      last_seen: string;
      taxonomy: string | null;
    }[];
  } | null;
}) {
  const avg = dwell?.avg_dwell_seconds ?? 0;
  const target = dwell?.target_seconds ?? 300;
  const pct = Math.min(100, (avg / target) * 100);
  const statusKind: StatusKind =
    avg >= target ? "good" : avg >= target * 0.5 ? "warning" : "serious";
  const statusLabel =
    avg >= target ? "Above 5m target" : avg >= target * 0.5 ? "Approaching target" : "Below target";
  const barColor =
    statusKind === "good" ? SOC.good : statusKind === "warning" ? SOC.warning : SOC.serious;

  const activeSessions = dwell?.sessions ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left 5 cols: meter + summary KPIs */}
      <div className="flex flex-col justify-between space-y-4 lg:col-span-5">
        <div className="rounded-lg border border-white/[0.06] bg-[#131312] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
                Mean Multi-Turn Dwell
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-2xl font-semibold tabular-nums text-white">
                  {fmtDuration(avg)}
                </span>
                <span className="font-mono text-xs text-[#898781]">
                  / target {fmtDuration(target)}
                </span>
              </div>
            </div>
            <StatusChip kind={statusKind} label={statusLabel} compact />
          </div>

          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${pct}%`, backgroundColor: barColor }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-2">
          <MiniStat
            label="Quarantined"
            value={dwell ? String(dwell.captured_sessions) : "—"}
            hint="sessions"
          />
          <MiniStat
            label="Median Dwell"
            value={dwell ? fmtDuration(dwell.median_dwell_seconds) : "—"}
            hint="multi-turn"
          />
          <MiniStat
            label="Max Dwell"
            value={dwell ? fmtDuration(dwell.max_dwell_seconds) : "—"}
            hint="longest trap"
          />
          <MiniStat
            label="Avg Maze Turns"
            value={dwell ? dwell.avg_turns_in_maze.toFixed(1) : "—"}
            hint="turns/session"
          />
        </div>
      </div>

      {/* Right 7 cols: recent quarantined sessions */}
      <div className="rounded-lg border border-white/[0.06] bg-[#131312] p-3 lg:col-span-7">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
            Recent Quarantined Sessions
          </span>
          <span className="font-mono text-[10px] text-[#898781]">
            showing latest {Math.min(activeSessions.length, 20)}
          </span>
        </div>

        {activeSessions.length === 0 ? (
          <Empty label="No attackers trapped in the Mirror Maze yet" />
        ) : (
          <div className="soc-scroll max-h-52 divide-y divide-white/[0.05] overflow-y-auto pr-1">
            {activeSessions.map((s) => {
              const taxColor = s.taxonomy
                ? TAXONOMY_COLOR_FALLBACK[s.taxonomy] ?? SOC.muted
                : SOC.muted;
              return (
                <div
                  key={s.session_id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: taxColor }}
                    />
                    <span className="truncate font-mono text-[#ffffff]">
                      {s.session_id}
                    </span>
                    {s.taxonomy && (
                      <span className="hidden rounded bg-white/[0.05] px-1.5 py-0.5 font-mono text-[10px] text-[#c3c2b7] sm:inline">
                        {s.taxonomy}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#898781]">
                    <span>
                      <span className="text-[#c3c2b7]">{s.turns_in_maze}</span>{" "}
                      {s.turns_in_maze === 1 ? "turn" : "turns"}
                    </span>
                    <span className="w-16 text-right text-white">
                      {fmtDuration(s.dwell_seconds)}
                    </span>
                    <span className="hidden w-28 text-right text-[10px] sm:inline">
                      {fmtDateShort(s.last_seen)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function MiniStat({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-[#131312] px-3 py-2.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-[#898781]">
        {label}
      </div>
      <div className="mt-1 font-mono text-base font-semibold tabular-nums text-white">
        {value}
      </div>
      <div className="text-[10px] text-[#898781]">{hint}</div>
    </div>
  );
}

/** Compact inline threat-score gauge for the live forensic table. */
export function ThreatScoreBar({ score }: { score: number | null }) {
  if (score == null) return <span className="font-mono text-[#898781]">—</span>;
  const clamped = Math.max(0, Math.min(1, score));
  const color =
    clamped >= 0.7 ? SOC.serious : clamped >= 0.4 ? SOC.warning : SOC.good;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full"
          style={{ width: `${clamped * 100}%`, backgroundColor: color }}
        />
      </div>
      <span className="w-9 font-mono text-[11px] tabular-nums text-[#c3c2b7]">
        {clamped.toFixed(2)}
      </span>
    </div>
  );
}

export function TierBadge({ tier }: { tier: string }) {
  const meta = TIER_META[tier];
  const color = meta?.color ?? SOC.muted;
  const label = meta?.label ?? tier;
  return (
    <span className="inline-flex items-center gap-1.5 rounded border border-white/10 bg-white/[0.03] px-1.5 py-0.5 font-mono text-[11px] text-[#c3c2b7]">
      <span
        className="inline-block h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}

export function RouteBadge({ route }: { route: string }) {
  if (route === "mirror_maze") {
    return <StatusChip kind="serious" label="mirror maze" compact />;
  }
  if (route === "production") {
    return <StatusChip kind="good" label="production" compact />;
  }
  return <StatusChip kind="warning" label={route || "degraded"} compact />;
}

export function TaxonomyTag({ taxonomy }: { taxonomy: string | null }) {
  if (!taxonomy) return <span className="text-[#898781]">—</span>;
  const color = TAXONOMY_COLOR_FALLBACK[taxonomy] ?? SOC.muted;
  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#c3c2b7]">
      <span
        className="inline-block h-2 w-2 shrink-0 rounded-sm"
        style={{ backgroundColor: color }}
      />
      <span>{taxonomy}</span>
    </span>
  );
}

function Empty({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center rounded-lg border border-dashed border-white/10 py-8 text-xs text-[#898781]">
      {label}
    </div>
  );
}
