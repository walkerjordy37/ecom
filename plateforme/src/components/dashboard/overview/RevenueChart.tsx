"use client";

import { useState } from "react";
import { RevenueDataPoint } from "@/types/dashboard";
import { DashboardCard, CardHeader } from "@/components/dashboard/ui/DashboardCard";
import { formatFcfa } from "@/lib/utils";

interface RevenueChartProps {
  dataPoints: RevenueDataPoint[];
}

export default function RevenueChart({ dataPoints }: RevenueChartProps) {
  const [hoverIndex, setHoverIndex] = useState<number | null>(4); // Default tooltip highlight

  const maxVal = Math.max(...dataPoints.map((d) => d.currentPeriodFcfa)) * 1.15;
  const chartHeight = 180;
  const chartWidth = 500;

  // Transform coordinates to SVG path string
  const pointsCurrent = dataPoints.map((d, idx) => {
    const x = (idx / (dataPoints.length - 1)) * chartWidth;
    const y = chartHeight - (d.currentPeriodFcfa / maxVal) * chartHeight;
    return `${x},${y}`;
  });

  const pointsPrevious = dataPoints.map((d, idx) => {
    const x = (idx / (dataPoints.length - 1)) * chartWidth;
    const y = chartHeight - (d.previousPeriodFcfa / maxVal) * chartHeight;
    return `${x},${y}`;
  });

  const currentPath = `M ${pointsCurrent.join(" L ")}`;
  const previousPath = `M ${pointsPrevious.join(" L ")}`;
  const areaPath = `M ${pointsCurrent[0]} L ${pointsCurrent.join(" L ")} L ${chartWidth},${chartHeight} L 0,${chartHeight} Z`;

  const activePoint = hoverIndex !== null ? dataPoints[hoverIndex] : dataPoints[dataPoints.length - 1];
  const totalCurrent = dataPoints.reduce((s, d) => s + d.currentPeriodFcfa, 0);
  const totalPrevious = dataPoints.reduce((s, d) => s + d.previousPeriodFcfa, 0);
  const delta = totalPrevious ? ((totalCurrent - totalPrevious) / totalPrevious) * 100 : 0;

  return (
    <DashboardCard className="p-6">
      {/* Header Info */}
      <CardHeader
        title={
          <>
            <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-gold-strong">
              Chiffre d&apos;Affaires Cumulé
            </span>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <h3 className="font-display text-3xl font-bold text-ink-950">{formatFcfa(totalCurrent)}</h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 font-mono text-xs font-semibold text-green-700">
                ▲ +{delta.toFixed(1)}% vs période précédente
              </span>
            </div>
          </>
        }
        action={
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
              <span className="text-ink-600">Période actuelle</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-ink-300" />
              <span className="text-ink-400">Période précédente</span>
            </div>
          </div>
        }
      />

      {/* SVG Line Chart */}
      <div className="relative mt-6 h-52 w-full">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="h-full w-full overflow-visible">
          <defs>
            <linearGradient id="blueGradientArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2563eb" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Grid horizontal lines */}
          <line x1="0" y1="0" x2={chartWidth} y2="0" stroke="rgba(11,22,38,0.07)" strokeDasharray="3 3" />
          <line x1="0" y1={chartHeight * 0.33} x2={chartWidth} y2={chartHeight * 0.33} stroke="rgba(11,22,38,0.07)" strokeDasharray="3 3" />
          <line x1="0" y1={chartHeight * 0.66} x2={chartWidth} y2={chartHeight * 0.66} stroke="rgba(11,22,38,0.07)" strokeDasharray="3 3" />
          <line x1="0" y1={chartHeight} x2={chartWidth} y2={chartHeight} stroke="rgba(11,22,38,0.12)" />

          {/* Previous Period Line */}
          <path d={previousPath} fill="none" stroke="rgba(11,22,38,0.22)" strokeWidth="2" strokeDasharray="4 4" />

          {/* Current Period Area */}
          <path d={areaPath} fill="url(#blueGradientArea)" />

          {/* Current Period Main Line */}
          <path d={currentPath} fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" />

          {/* Interactive Nodes */}
          {dataPoints.map((d, idx) => {
            const x = (idx / (dataPoints.length - 1)) * chartWidth;
            const y = chartHeight - (d.currentPeriodFcfa / maxVal) * chartHeight;
            const isHovered = hoverIndex === idx;

            return (
              <g key={d.date} onMouseEnter={() => setHoverIndex(idx)} className="cursor-pointer">
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? "6" : "4"}
                  fill={isHovered ? "#1d4ed8" : "#2563eb"}
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="transition-all duration-200"
                />
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip card */}
        {hoverIndex !== null && (
          <div
            className="pointer-events-none absolute top-2 z-20 rounded-xl border border-line bg-white p-3 shadow-xl shadow-ink-950/10 transition-all duration-200"
            style={{
              left: `${Math.min(Math.max((hoverIndex / (dataPoints.length - 1)) * 90, 5), 75)}%`,
            }}
          >
            <p className="font-mono text-[10px] font-semibold uppercase text-gold-strong">{activePoint.date}</p>
            <p className="mt-0.5 font-display text-sm font-bold text-ink-950">{formatFcfa(activePoint.currentPeriodFcfa)}</p>
            <p className="text-[10px] text-ink-400">Précédent : {formatFcfa(activePoint.previousPeriodFcfa)}</p>
          </div>
        )}
      </div>

      {/* X-Axis labels */}
      <div className="flex justify-between border-t border-line pt-3 font-mono text-[11px] text-ink-400">
        {dataPoints.map((d) => (
          <span key={d.date}>{d.date}</span>
        ))}
      </div>
    </DashboardCard>
  );
}
