import React from "react";

/**
 * Pure SVG + CSS cybersecurity perimeter backdrop.
 * Zero canvas loops, respects prefers-reduced-motion, adheres to design.md §2
 * dark SOC palette (#0d0d0d plane, #3987e5/#86b6ef blue, #0ca30c/#ec835a signals).
 */
export function CyberBackdrop() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Base tactical grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(57,135,229,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(57,135,229,0.06)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_85%_75%_at_50%_38%,#000_40%,transparent_100%)]" />

      {/* Fine sub-grid */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:14px_14px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_30%,transparent_100%)]" />

      {/* Central blue-cobalt SOC radial glow */}
      <div className="absolute inset-x-0 top-0 h-[760px] bg-[radial-gradient(ellipse_65%_50%_at_50%_35%,rgba(57,135,229,0.20),rgba(24,79,149,0.08)_50%,transparent_78%)]" />

      {/* Subtle horizontal perimeter scan beam */}
      <div className="cyber-scanline absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-transparent via-[#3987e5]/[0.07] to-transparent" />

      {/* Vector cyber defense topology: concentric radar rings + live packet traces */}
      <svg
        viewBox="0 0 1440 820"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full opacity-90"
      >
        <defs>
          <radialGradient id="coreShieldGlow" cx="50%" cy="46%" r="45%">
            <stop offset="0%" stopColor="#3987e5" stopOpacity="0.16" />
            <stop offset="60%" stopColor="#184f95" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#0d0d0d" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx="720" cy="380" r="360" fill="url(#coreShieldGlow)" />

        {/* Concentric defense rings */}
        <circle
          cx="720"
          cy="380"
          r="190"
          fill="none"
          stroke="rgba(134,182,239,0.12)"
          strokeWidth="1"
          strokeDasharray="4 8"
        />
        <circle
          cx="720"
          cy="380"
          r="290"
          fill="none"
          stroke="rgba(57,135,229,0.12)"
          strokeWidth="1"
        />
        <circle
          cx="720"
          cy="380"
          r="400"
          fill="none"
          stroke="rgba(57,135,229,0.08)"
          strokeWidth="1"
          strokeDasharray="2 12"
        />
        <circle
          cx="720"
          cy="380"
          r="520"
          fill="none"
          stroke="rgba(255,255,255,0.04)"
          strokeWidth="1"
        />

        {/* Crosshair axis lines */}
        <line
          x1="120"
          y1="380"
          x2="1320"
          y2="380"
          stroke="rgba(57,135,229,0.08)"
          strokeWidth="1"
        />
        <line
          x1="720"
          y1="40"
          x2="720"
          y2="760"
          stroke="rgba(57,135,229,0.08)"
          strokeWidth="1"
        />

        {/* Left incoming cyber circuit traces */}
        <path
          d="M 0 210 L 210 210 L 285 285 L 430 285"
          fill="none"
          stroke="rgba(57,135,229,0.22)"
          strokeWidth="1.2"
        />
        <path
          d="M 0 210 L 210 210 L 285 285 L 430 285"
          fill="none"
          stroke="#86b6ef"
          strokeWidth="1.5"
          className="cyber-trace"
          opacity="0.55"
        />

        <path
          d="M 0 530 L 180 530 L 260 450 L 430 450"
          fill="none"
          stroke="rgba(236,131,90,0.18)"
          strokeWidth="1.2"
        />
        <path
          d="M 0 530 L 180 530 L 260 450 L 430 450"
          fill="none"
          stroke="#ec835a"
          strokeWidth="1.5"
          className="cyber-trace-slow"
          opacity="0.55"
        />

        {/* Right outgoing cyber circuit traces */}
        <path
          d="M 1010 285 L 1160 285 L 1235 210 L 1440 210"
          fill="none"
          stroke="rgba(12,163,12,0.18)"
          strokeWidth="1.2"
        />
        <path
          d="M 1010 285 L 1160 285 L 1235 210 L 1440 210"
          fill="none"
          stroke="#0ca30c"
          strokeWidth="1.5"
          className="cyber-trace-slow"
          opacity="0.5"
        />

        <path
          d="M 1010 450 L 1185 450 L 1265 530 L 1440 530"
          fill="none"
          stroke="rgba(57,135,229,0.22)"
          strokeWidth="1.2"
        />
        <path
          d="M 1010 450 L 1185 450 L 1265 530 L 1440 530"
          fill="none"
          stroke="#3987e5"
          strokeWidth="1.5"
          className="cyber-trace"
          opacity="0.55"
        />

        {/* Perimeter terminal nodes */}
        <circle cx="210" cy="210" r="3" fill="#86b6ef" opacity="0.5" />
        <circle cx="430" cy="285" r="3.5" fill="#3987e5" opacity="0.6" />
        <circle cx="260" cy="450" r="3" fill="#ec835a" opacity="0.55" />
        <circle cx="430" cy="450" r="3.5" fill="#ec835a" opacity="0.6" />
        <circle cx="1010" cy="285" r="3.5" fill="#0ca30c" opacity="0.55" />
        <circle cx="1235" cy="210" r="3" fill="#0ca30c" opacity="0.5" />
        <circle cx="1010" cy="450" r="3.5" fill="#3987e5" opacity="0.6" />
        <circle cx="1265" cy="530" r="3" fill="#86b6ef" opacity="0.5" />

        {/* Subtle hex shield outline behind center */}
        <polygon
          points="720,160 910,270 910,490 720,600 530,490 530,270"
          fill="none"
          stroke="rgba(134,182,239,0.09)"
          strokeWidth="1.2"
        />
      </svg>

      {/* Faint cyber telemetry HUD markers in corners */}
      <div className="absolute left-6 top-20 hidden font-mono text-[10px] tracking-[0.18em] text-[#86b6ef]/30 lg:block">
        SEC.LAYER // INTENT-SIEVE-V3
      </div>
      <div className="absolute right-6 top-20 hidden font-mono text-[10px] tracking-[0.18em] text-[#86b6ef]/30 lg:block">
        SANDBOX // ZERO-EGRESS-CONTAINER
      </div>
    </div>
  );
}
