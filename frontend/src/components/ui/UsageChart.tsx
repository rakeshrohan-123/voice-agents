import React, { useId } from 'react';
import { cn } from '../../lib/utils';

export interface ChartPoint {
  label: string;
  value: number;
}

export interface UsageChartProps {
  data: ChartPoint[];
  height?: number;
  tone?: 'brand' | 'emerald' | 'ink';
  valueFormatter?: (v: number) => string;
  className?: string;
}

const tones = {
  brand: { stroke: '#5146E5', fill: '#5146E5' },
  emerald: { stroke: '#16A34A', fill: '#16A34A' },
  ink: { stroke: '#172033', fill: '#172033' },
};

/** Dependency-free area chart. Renders a smooth baseline with grid and axis labels. */
export const UsageChart: React.FC<UsageChartProps> = ({ data, height = 180, tone = 'brand', valueFormatter, className }) => {
  const gradientId = useId().replace(/[:]/g, '');
  if (data.length === 0) return null;

  const width = 560;
  const padX = 8;
  const padTop = 12;
  const padBottom = 24;
  const chartH = height - padTop - padBottom;
  const max = Math.max(...data.map((d) => d.value), 1);
  const min = 0;
  const stepX = (width - padX * 2) / Math.max(1, data.length - 1);

  const points = data.map((d, i) => {
    const x = padX + i * stepX;
    const y = padTop + chartH - ((d.value - min) / (max - min)) * chartH;
    return { x, y, ...d };
  });

  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${points[points.length - 1].x.toFixed(1)},${padTop + chartH} L${points[0].x.toFixed(1)},${padTop + chartH} Z`;

  const gridLines = [0, 0.25, 0.5, 0.75, 1].map((f) => padTop + chartH * f);

  return (
    <div className={cn('w-full', className)}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full" role="img" aria-label="Usage chart">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={tones[tone].fill} stopOpacity="0.16" />
            <stop offset="100%" stopColor={tones[tone].fill} stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {gridLines.map((y, i) => (
          <line key={i} x1={padX} x2={width - padX} y1={y} y2={y} stroke="#EEF0F3" strokeWidth="1" />
        ))}
        <path d={area} fill={`url(#${gradientId})`} />
        <path d={line} fill="none" stroke={tones[tone].stroke} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="2.5" fill="white" stroke={tones[tone].stroke} strokeWidth="1.5" />
            {(i === 0 || i === points.length - 1 || i % Math.ceil(points.length / 6) === 0) && (
              <text x={p.x} y={height - 6} textAnchor="middle" fontSize="9.5" fill="#94A3B8">
                {p.label}
              </text>
            )}
          </g>
        ))}
        <text x={padX} y={padTop - 2} fontSize="9.5" fill="#94A3B8">
          {valueFormatter ? valueFormatter(max) : max}
        </text>
      </svg>
    </div>
  );
};

/** Tiny inline sparkline for KPI cards. */
export const Sparkline: React.FC<{ data: number[]; width?: number; height?: number; tone?: 'brand' | 'emerald' | 'ink' }> = ({
  data,
  width = 96,
  height = 28,
  tone = 'brand',
}) => {
  if (data.length < 2) return null;
  const max = Math.max(...data, 1);
  const min = Math.min(...data, 0);
  const stepX = width / (data.length - 1);
  const pts = data.map((v, i) => {
    const x = i * stepX;
    const y = height - 2 - ((v - min) / Math.max(1, max - min)) * (height - 4);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <polyline points={pts.join(' ')} fill="none" stroke={tones[tone].stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};
