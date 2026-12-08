"use client";

import React from "react";

interface MetricBar {
  label: string;
  value: number;
  color: string;
}

/**
 * Nixtio-inspired Segmented Pastel Semi-Circle Arc Gauge.
 * Replaces stiff wireframe radar diagrams with tactile warm pastel blocks
 * showing live kcal & flavor intensity cleanly inside progressive disclosure.
 */
export function PastelArcGauge({
  kcal,
  goalKcal = 420,
  subtitle,
  metrics,
  accentHex = "#356854",
  softHex = "#D8E7DD",
}: {
  kcal: number;
  goalKcal?: number;
  subtitle: string;
  metrics: MetricBar[];
  accentHex?: string;
  softHex?: string;
}) {
  const segments = 12;
  const filledCount = Math.max(
    1,
    Math.min(segments, Math.round((kcal / goalKcal) * segments))
  );

  const cx = 120;
  const cy = 104;
  const outerR = 86;
  const innerR = 58;

  const arcSegmentPath = (index: number) => {
    const gap = 0.045;
    const totalAngle = Math.PI;
    const step = totalAngle / segments;
    const a0 = Math.PI + index * step + gap;
    const a1 = Math.PI + (index + 1) * step - gap;

    const x0 = cx + Math.cos(a0) * outerR;
    const y0 = cy + Math.sin(a0) * outerR;
    const x1 = cx + Math.cos(a1) * outerR;
    const y1 = cy + Math.sin(a1) * outerR;
    const x2 = cx + Math.cos(a1) * innerR;
    const y2 = cy + Math.sin(a1) * innerR;
    const x3 = cx + Math.cos(a0) * innerR;
    const y3 = cy + Math.sin(a0) * innerR;

    return `M ${x0.toFixed(1)} ${y0.toFixed(1)} A ${outerR} ${outerR} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)} A ${innerR} ${innerR} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)} Z`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
        <div className="relative flex w-56 shrink-0 flex-col items-center">
          <svg
            viewBox="0 0 240 122"
            className="h-28 w-56"
            role="img"
            aria-label={`Estimasi energi sekitar ${kcal} kilokalori`}
          >
            {Array.from({ length: segments }, (_, i) => {
              const active = i < filledCount;
              return (
                <path
                  key={i}
                  d={arcSegmentPath(i)}
                  fill={active ? accentHex : softHex}
                  fillOpacity={active ? 0.55 + (i / segments) * 0.45 : 0.72}
                />
              );
            })}
          </svg>
          <div className="pointer-events-none -mt-12 text-center">
            <p className="font-mono-spec text-2xl font-medium leading-none text-[#232A26]">
              ~{kcal}
            </p>
            <p className="mt-0.5 text-[11px] font-semibold text-[#525E57]">
              kkal estimasi
            </p>
          </div>
        </div>

        <div className="w-full flex-1 space-y-2.5">
          <p className="text-xs font-medium leading-relaxed text-[#232A26]">
            {subtitle}
          </p>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2">
            {metrics.map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex justify-between text-[11px] text-[#525E57]">
                  <span>{m.label}</span>
                  <span className="font-mono-spec">{m.value}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ECE6DC]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${m.value}%`, backgroundColor: m.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
