import { useRef, useState } from "react";

type Slice = { value: number; color: string; label: string };

export function RingChart({
  slices,
  size = 168,
  thickness = 18,
  centerLabel,
  centerSub,
}: {
  slices: Slice[];
  size?: number;
  thickness?: number;
  centerLabel: string;
  centerSub?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [tip, setTip] = useState({ x: 0, y: 0 });

  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  const trackTip = (e: React.MouseEvent) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setTip({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={containerRef}
      className="relative inline-block"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={centerLabel}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--color-border)"
            strokeWidth={thickness}
          />
          {total > 0 &&
            slices.map((s, i) => {
              const len = (s.value / total) * c;
              const dash = `${Math.max(len - 2, 0)} ${c - Math.max(len - 2, 0)}`;
              const arcOffset = -offset;
              offset += len;
              return (
                <g key={s.label}>
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke={s.color}
                    strokeWidth={hovered === i ? thickness + 2 : thickness}
                    strokeDasharray={dash}
                    strokeDashoffset={arcOffset}
                    strokeLinecap="butt"
                    style={{ transition: "stroke-width 120ms ease" }}
                    pointerEvents="none"
                  />
                  <circle
                    cx={size / 2}
                    cy={size / 2}
                    r={r}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={thickness + 14}
                    strokeDasharray={dash}
                    strokeDashoffset={arcOffset}
                    strokeLinecap="butt"
                    pointerEvents="stroke"
                    className="cursor-pointer"
                    onMouseEnter={() => setHovered(i)}
                    onMouseMove={trackTip}
                    onMouseLeave={() => setHovered(null)}
                  />
                </g>
              );
            })}
        </g>
        <text
          x="50%"
          y={centerSub ? "47%" : "52%"}
          textAnchor="middle"
          dominantBaseline="middle"
          className="fill-foreground font-display"
          style={{ fontSize: size * 0.2, fontWeight: 700 }}
        >
          {centerLabel}
        </text>
        {centerSub && (
          <text
            x="50%"
            y="63%"
            textAnchor="middle"
            dominantBaseline="middle"
            className="fill-muted-foreground"
            style={{ fontSize: size * 0.085, letterSpacing: "0.12em" }}
          >
            {centerSub}
          </text>
        )}
      </svg>

      {hovered !== null && total > 0 && (
        (() => {
          const slice = slices[hovered];
          if (!slice) return null;
          return (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full border border-border bg-card px-2 py-1 text-xs font-medium whitespace-nowrap text-foreground shadow-md"
              style={{
                left: Math.min(Math.max(tip.x, 44), size - 44),
                top: Math.max(tip.y - 10, 2),
              }}
            >
              {slice.label} · {Math.round((slice.value / total) * 1000) / 10}%
            </div>
          );
        })()
      )}
    </div>
  );
}
