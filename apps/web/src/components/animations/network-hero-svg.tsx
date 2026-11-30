"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { MUMBAI_STATIONS, RAILWAY_LINES, type RailwayLineId } from "@railpulse/constants";
import { cn } from "@/lib/utils";

interface NetworkNode {
  x: number;
  y: number;
  code: string;
  label: string;
  line: RailwayLineId;
  color: string;
}

const NETWORK_NODES: readonly NetworkNode[] = [
  { x: 48, y: 56, code: "CCG", label: "CCG", line: "WR", color: "#22D3EE" },
  { x: 210, y: 56, code: "DR", label: "DR", line: "WR", color: "#22D3EE" },
  { x: 340, y: 56, code: "BA", label: "BA", line: "WR", color: "#22D3EE" },
  { x: 470, y: 56, code: "ADH", label: "ADH", line: "WR", color: "#22D3EE" },
  { x: 592, y: 56, code: "BVI", label: "BVI", line: "WR", color: "#22D3EE" },

  { x: 56, y: 118, code: "CSMT", label: "CSMT", line: "CR", color: "#3B82F6" },
  { x: 210, y: 118, code: "DR", label: "DR", line: "CR", color: "#3B82F6" },
  { x: 355, y: 118, code: "CLA", label: "CLA", line: "CR", color: "#3B82F6" },
  { x: 470, y: 118, code: "GC", label: "GC", line: "CR", color: "#3B82F6" },
  { x: 586, y: 118, code: "TNA", label: "TNA", line: "CR", color: "#3B82F6" },

  { x: 56, y: 180, code: "CSMT", label: "CSMT", line: "HR", color: "#10B981" },
  { x: 355, y: 180, code: "CLA", label: "CLA", line: "HR", color: "#10B981" },
  { x: 525, y: 180, code: "VSH", label: "VSH", line: "HR", color: "#10B981" },

  { x: 586, y: 224, code: "TNA", label: "TNA (TH)", line: "TH", color: "#F59E0B" },
  { x: 525, y: 224, code: "VSH", label: "VSH (TH)", line: "TH", color: "#F59E0B" },
];

export interface NetworkHeroSvgProps {
  activeLine?: RailwayLineId;
  onSelectLine?: (line: RailwayLineId) => void;
}

export function NetworkHeroSvg({ activeLine = "WR", onSelectLine }: NetworkHeroSvgProps) {
  const reducedMotion = useReducedMotion();
  const [selectedCode, setSelectedCode] = useState<string>("DR");

  const stationMeta =
    MUMBAI_STATIONS.find((s) => s.code === selectedCode) ?? MUMBAI_STATIONS[2]!;
  const lineMeta = RAILWAY_LINES[activeLine];

  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-(--rp-border) bg-midnight p-4 text-ice-white shadow-(--rp-shadow-lg) sm:p-6"
      aria-label="Interactive schematic diagram of Mumbai suburban railway corridors"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-mono uppercase tracking-wider text-electric-cyan">
          Mumbai Corridor Schematic
        </span>
        <span className="rounded border border-electric-cyan/30 bg-electric-cyan/10 px-2 py-0.5 font-mono text-[10px] text-electric-cyan">
          ILLUSTRATIVE TOPOLOGY
        </span>
      </div>

      {/* Corridor Filter Pills */}
      <div className="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Highlight railway corridor">
        {(["WR", "CR", "HR", "TH"] as const).map((lineId) => {
          const meta = RAILWAY_LINES[lineId];
          const isActive = activeLine === lineId;
          return (
            <button
              key={lineId}
              type="button"
              onClick={() => onSelectLine?.(lineId)}
              aria-pressed={isActive}
              className={cn(
                "cursor-pointer rounded-md border px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors",
                isActive
                  ? "border-electric-cyan bg-electric-cyan/15 text-electric-cyan"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/25",
              )}
            >
              {meta.id} · {meta.shortName}
            </button>
          );
        })}
      </div>

      <svg
        viewBox="0 0 640 256"
        className="h-auto w-full"
        role="img"
        aria-label="Mumbai Western, Central, Harbour, and Trans-Harbour corridor schematic"
      >
        {/* Telemetry Grid */}
        <g stroke="#172235" strokeWidth="1">
          <line x1="0" y1="56" x2="640" y2="56" />
          <line x1="0" y1="118" x2="640" y2="118" />
          <line x1="0" y1="180" x2="640" y2="180" />
          <line x1="0" y1="224" x2="640" y2="224" />
        </g>

        {/* Western Line */}
        <path
          d="M 48 56 L 592 56"
          stroke="#22D3EE"
          strokeWidth={activeLine === "WR" ? "4" : "2.5"}
          strokeOpacity={activeLine === "WR" ? "0.95" : "0.35"}
          fill="none"
        />
        {/* Central Line */}
        <path
          d="M 56 118 L 586 118"
          stroke="#3B82F6"
          strokeWidth={activeLine === "CR" ? "4" : "2.5"}
          strokeOpacity={activeLine === "CR" ? "0.95" : "0.35"}
          fill="none"
        />
        {/* Harbour Line */}
        <path
          d="M 56 180 L 525 180"
          stroke="#10B981"
          strokeWidth={activeLine === "HR" ? "4" : "2.5"}
          strokeOpacity={activeLine === "HR" ? "0.95" : "0.35"}
          fill="none"
        />
        {/* Trans-Harbour Line */}
        <path
          d="M 525 224 L 586 224"
          stroke="#F59E0B"
          strokeWidth={activeLine === "TH" ? "4" : "2.5"}
          strokeOpacity={activeLine === "TH" ? "0.95" : "0.45"}
          fill="none"
        />

        {/* Interchanges: Dadar (WR-CR), Kurla (CR-HR), Thane (CR-TH), Vashi (HR-TH) */}
        <g stroke="#F8FAFC" strokeWidth="1.5" strokeDasharray="4 4" strokeOpacity="0.4">
          <line x1="210" y1="56" x2="210" y2="118" />
          <line x1="355" y1="118" x2="355" y2="180" />
          <line x1="586" y1="118" x2="586" y2="224" />
          <line x1="525" y1="180" x2="525" y2="224" />
        </g>

        {/* Animated Train Indicators (transform-only, paused under reduced motion) */}
        {!reducedMotion ? (
          <>
            <motion.g
              animate={{ x: [0, 440, 0] }}
              transition={{ duration: 13, repeat: Infinity, ease: "linear" }}
            >
              <rect x="70" y="51" width="18" height="10" rx="5" fill="#22D3EE" />
            </motion.g>
            <motion.g
              animate={{ x: [0, -420, 0] }}
              transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            >
              <rect x="515" y="113" width="18" height="10" rx="5" fill="#3B82F6" />
            </motion.g>
            <motion.g
              animate={{ x: [0, 390, 0] }}
              transition={{ duration: 17, repeat: Infinity, ease: "linear" }}
            >
              <rect x="82" y="175" width="18" height="10" rx="5" fill="#10B981" />
            </motion.g>
          </>
        ) : (
          <>
            <rect x="260" y="51" width="18" height="10" rx="5" fill="#22D3EE" />
            <rect x="290" y="113" width="18" height="10" rx="5" fill="#3B82F6" />
            <rect x="260" y="175" width="18" height="10" rx="5" fill="#10B981" />
          </>
        )}

        {/* Interactive Station Nodes */}
        {NETWORK_NODES.map((node) => {
          const isSelected = node.code === selectedCode;
          return (
            <g
              key={`${node.line}-${node.code}-${node.y}`}
              className="cursor-pointer"
              onClick={() => setSelectedCode(node.code)}
            >
              <circle
                cx={node.x}
                cy={node.y}
                r={isSelected ? "7" : "5"}
                fill="#070B14"
                stroke={node.color}
                strokeWidth={isSelected ? "3" : "2"}
              />
              <text
                x={node.x}
                y={node.y + 18}
                textAnchor="middle"
                fill={isSelected ? "#F8FAFC" : "#94A3B8"}
                fontSize="9.5"
                fontWeight={isSelected ? "700" : "500"}
                fontFamily="monospace"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Station Telemetry Footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-deep-navy/80 px-3.5 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: lineMeta.accentHex }}
            aria-hidden="true"
          />
          <span className="font-display font-semibold text-ice-white">
            {stationMeta.name} ({stationMeta.code})
          </span>
            <span className="font-devanagari text-slate-400">
              {stationMeta.nameMr}
            </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-slate-300">
          <span>{stationMeta.platforms} Platforms</span>
          <span>{stationMeta.isInterchange ? "Interchange" : "Corridor Stop"}</span>
        </div>
      </div>
    </div>
  );
}
