import { useId } from "react";
import type { TrendPoint } from "../../types";
import { faScore } from "../../lib/format";

interface Point {
  x: number;
  y: number;
}

function smoothPath(points: Point[]): string {
  if (points.length < 2) return "";
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

export function PerformanceChart({ data }: { data: TrendPoint[] }) {
  const gradientId = `perf-${useId().replace(/[:]/g, "")}`;

  const width = 680;
  const height = 248;
  const pad = { top: 26, right: 42, bottom: 34, left: 16 };
  const innerWidth = width - pad.left - pad.right;
  const innerHeight = height - pad.top - pad.bottom;

  const values = data.map((point) => point.average);
  const rawMin = Math.min(...values, 20);
  const rawMax = Math.max(...values, 0);
  const low = Math.max(0, Math.floor(rawMin) - 1);
  const high = Math.min(20, Math.ceil(rawMax) + 1);
  const span = Math.max(high - low, 1);

  const step = data.length > 1 ? innerWidth / (data.length - 1) : 0;
  const points: Point[] = data.map((point, index) => ({
    x: width - pad.right - index * step,
    y: pad.top + innerHeight - ((point.average - low) / span) * innerHeight,
  }));

  const ticks = 4;
  const tickValues = Array.from({ length: ticks + 1 }, (_, index) =>
    Math.round(low + (span / ticks) * index)
  );

  const linePath = smoothPath(points);
  const last = points[points.length - 1];
  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x} ${pad.top + innerHeight} L ${points[0].x} ${
          pad.top + innerHeight
        } Z`
      : "";

  return (
    <svg
      className="chart-svg"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="نمودار روند میانگین نمرات در هفته‌های اخیر"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>

      <g className="chart-grid">
        {tickValues.map((tick) => {
          const y = pad.top + innerHeight - ((tick - low) / span) * innerHeight;
          return (
            <g key={tick}>
              <line x1={pad.left} x2={width - pad.right} y1={y} y2={y} />
              <text x={width - 4} y={y + 4} textAnchor="start" className="chart-axis">
                {faScore(tick)}
              </text>
            </g>
          );
        })}
      </g>

      {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
      <path d={linePath} className="chart-line" />

      {points.map((point, index) => (
        <circle
          key={`dot-${data[index].month}`}
          cx={point.x}
          cy={point.y}
          r={index === points.length - 1 ? 5 : 3.4}
          className={`chart-dot ${index === points.length - 1 ? "chart-dot--last" : ""}`}
        >
          <title>{`${data[index].month}: ${faScore(data[index].average)}`}</title>
        </circle>
      ))}

      {last && (
        <text x={last.x - 10} y={last.y - 12} textAnchor="end" className="chart-tag-text">
          {faScore(data[data.length - 1].average)}
        </text>
      )}

      {data.map((point, index) => (
        <text
          key={`label-${point.month}`}
          x={points[index].x}
          y={height - 10}
          textAnchor="middle"
          className="chart-axis"
        >
          {point.month}
        </text>
      ))}
    </svg>
  );
}
