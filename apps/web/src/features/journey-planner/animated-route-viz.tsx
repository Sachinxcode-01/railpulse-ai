"use client";

import { motion, useReducedMotion } from "motion/react";
import { RAILWAY_LINES } from "@railpulse/constants";
import type { JourneyAlternative } from "@railpulse/contracts";

export function AnimatedRouteViz({ journey }: { journey: JourneyAlternative }) {
  const reducedMotion = useReducedMotion();

  // Flatten all stations in order with leg color metadata
  const nodes: Array<{
    code: string;
    isInterchange: boolean;
    lineColor: string;
    lineId: string;
  }> = [];

  journey.legs.forEach((leg, legIndex) => {
    const color = RAILWAY_LINES[leg.line].accentHex;
    leg.intermediateStationCodes.forEach((code, idx) => {
      if (legIndex > 0 && idx === 0) {
        const prev = nodes[nodes.length - 1];
        if (prev) prev.isInterchange = true;
        return;
      }
      nodes.push({
        code,
        isInterchange: false,
        lineColor: color,
        lineId: leg.line,
      });
    });
  });

  const width = 640;
  const height = 148;
  const padX = 48;
  const lineY = 66;
  const stepX = nodes.length > 1 ? (width - padX * 2) / (nodes.length - 1) : 0;

  return (
    <div
      className="relative overflow-hidden rounded-xl border border-(--rp-border) bg-midnight p-3 text-ice-white sm:p-4"
      aria-label={`Animated route diagram for ${journey.legs.map((l) => `${l.fromStationCode} to ${l.toStationCode} on ${l.line}`).join(", ")}`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-mono uppercase tracking-wider text-electric-cyan">
          Route Topology Visualization
        </span>
        <span className="font-mono text-slate-400">
          {journey.totalStops} stop{journey.totalStops === 1 ? "" : "s"} · {journey.transferCount}{" "}
          transfer{journey.transferCount === 1 ? "" : "s"}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img">
        {/* Leg segments */}
        {nodes.slice(0, -1).map((node, idx) => {
          const next = nodes[idx + 1]!;
          const x1 = padX + idx * stepX;
          const x2 = padX + (idx + 1) * stepX;
          return (
            <g key={`seg-${node.code}-${next.code}-${idx}`}>
              <line
                x1={x1}
                y1={lineY}
                x2={x2}
                y2={lineY}
                stroke={next.lineColor}
                strokeOpacity={0.25}
                strokeWidth={6}
                strokeLinecap="round"
              />
              {reducedMotion ? (
                <line
                  x1={x1}
                  y1={lineY}
                  x2={x2}
                  y2={lineY}
                  stroke={next.lineColor}
                  strokeWidth={3}
                  strokeLinecap="round"
                />
              ) : (
                <motion.line
                  x1={x1}
                  y1={lineY}
                  x2={x2}
                  y2={lineY}
                  stroke={next.lineColor}
                  strokeWidth={3}
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.5, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                />
              )}
            </g>
          );
        })}

        {/* Animated glowing transit pulse */}
        {!reducedMotion && nodes.length > 1 && (
          <motion.circle
            r={5}
            cy={lineY}
            fill="#F8FAFC"
            stroke="#22D3EE"
            strokeWidth={2.5}
            initial={{ cx: padX, opacity: 0.9 }}
            animate={{ cx: [padX, width - padX], opacity: [0.95, 1, 0.95] }}
            transition={{
              duration: 2.8,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        )}

        {/* Station nodes */}
        {nodes.map((node, idx) => {
          const x = padX + idx * stepX;
          const isEndpoint = idx === 0 || idx === nodes.length - 1;
          return (
            <g key={`node-${node.code}-${idx}`}>
              {node.isInterchange && (
                <circle
                  cx={x}
                  cy={lineY}
                  r={12}
                  fill="none"
                  stroke="#F59E0B"
                  strokeWidth={1.5}
                  strokeDasharray="3 2"
                />
              )}
              <circle
                cx={x}
                cy={lineY}
                r={isEndpoint || node.isInterchange ? 7 : 5}
                fill="#070B14"
                stroke={node.isInterchange ? "#F59E0B" : node.lineColor}
                strokeWidth={2.5}
              />
              <text
                x={x}
                y={lineY + 24}
                textAnchor="middle"
                fill="#F8FAFC"
                fontSize={11}
                fontWeight={isEndpoint || node.isInterchange ? 700 : 500}
                fontFamily="monospace"
              >
                {node.code}
              </text>
              {node.isInterchange && (
                <text
                  x={x}
                  y={lineY - 20}
                  textAnchor="middle"
                  fill="#F59E0B"
                  fontSize={9}
                  fontWeight={700}
                  fontFamily="monospace"
                >
                  TRANSFER
                </text>
              )}
              {idx === 0 && (
                <text
                  x={x}
                  y={lineY - 20}
                  textAnchor="middle"
                  fill="#22D3EE"
                  fontSize={9}
                  fontWeight={700}
                  fontFamily="monospace"
                >
                  ORIGIN
                </text>
              )}
              {idx === nodes.length - 1 && (
                <text
                  x={x}
                  y={lineY - 20}
                  textAnchor="middle"
                  fill="#10B981"
                  fontSize={9}
                  fontWeight={700}
                  fontFamily="monospace"
                >
                  DEST
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
