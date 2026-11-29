"use client";

import { motion } from "motion/react";

export function NetworkHeroSvg() {
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-[var(--rp-border)] bg-[#070B14] p-4 sm:p-6"
      aria-label="Schematic diagram of Mumbai suburban railway corridors"
    >
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-mono uppercase tracking-wider text-[#22D3EE]">
          Corridor Telemetry Schematic
        </span>
        <span className="rounded border border-[#22D3EE]/30 bg-[#22D3EE]/10 px-2 py-0.5 font-mono text-[10px] text-[#22D3EE]">
          ILLUSTRATIVE TOPOLOGY
        </span>
      </div>

      <svg
        viewBox="0 0 640 240"
        className="h-auto w-full"
        role="img"
        aria-label="Mumbai Western, Central, and Harbour corridor schematic"
      >
        {/* Grid lines */}
        <g stroke="#172235" strokeWidth="1">
          <line x1="0" y1="60" x2="640" y2="60" />
          <line x1="0" y1="120" x2="640" y2="120" />
          <line x1="0" y1="180" x2="640" y2="180" />
        </g>

        {/* Western Line */}
        <path
          d="M 40 60 L 220 60 L 400 60 L 590 60"
          stroke="#22D3EE"
          strokeWidth="3"
          strokeOpacity="0.65"
          fill="none"
        />
        {/* Central Line */}
        <path
          d="M 50 120 L 220 120 L 380 120 L 580 120"
          stroke="#3B82F6"
          strokeWidth="3"
          strokeOpacity="0.65"
          fill="none"
        />
        {/* Harbour Line */}
        <path
          d="M 50 180 L 260 180 L 430 180 L 590 180"
          stroke="#10B981"
          strokeWidth="3"
          strokeOpacity="0.65"
          fill="none"
        />
        {/* Dadar Interchange Link */}
        <line
          x1="220"
          y1="60"
          x2="220"
          y2="120"
          stroke="#F8FAFC"
          strokeWidth="2"
          strokeDasharray="4 4"
          strokeOpacity="0.45"
        />

        {/* Animated Train Indicators (transform-only) */}
        <motion.circle
          cx="80"
          cy="60"
          r="6"
          fill="#22D3EE"
          animate={{ x: [0, 440, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "linear" }}
        />
        <motion.circle
          cx="520"
          cy="120"
          r="6"
          fill="#3B82F6"
          animate={{ x: [0, -420, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "linear" }}
        />
        <motion.circle
          cx="110"
          cy="180"
          r="6"
          fill="#10B981"
          animate={{ x: [0, 410, 0] }}
          transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
        />

        {/* Station Nodes */}
        {[
          { x: 40, y: 60, label: "CCG", color: "#22D3EE" },
          { x: 220, y: 60, label: "DR (WR)", color: "#22D3EE" },
          { x: 400, y: 60, label: "ADH", color: "#22D3EE" },
          { x: 590, y: 60, label: "BVI", color: "#22D3EE" },
          { x: 50, y: 120, label: "CSMT", color: "#3B82F6" },
          { x: 220, y: 120, label: "DR (CR)", color: "#3B82F6" },
          { x: 380, y: 120, label: "CLA", color: "#3B82F6" },
          { x: 580, y: 120, label: "TNA", color: "#3B82F6" },
          { x: 50, y: 180, label: "CSMT", color: "#10B981" },
          { x: 260, y: 180, label: "WAD", color: "#10B981" },
          { x: 430, y: 180, label: "VSH", color: "#10B981" },
          { x: 590, y: 180, label: "PNVL", color: "#10B981" },
        ].map((node) => (
          <g key={`${node.label}-${node.y}`}>
            <circle
              cx={node.x}
              cy={node.y}
              r="5"
              fill="#070B14"
              stroke={node.color}
              strokeWidth="2.5"
            />
            <text
              x={node.x}
              y={node.y + 20}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="10"
              fontFamily="monospace"
            >
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
