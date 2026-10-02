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
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div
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
            slices.map((s) => {
              const len = (s.value / total) * c;
              const dash = `${Math.max(len - 2, 0)} ${c - Math.max(len - 2, 0)}`;
              const arcOffset = -offset;
              offset += len;
              return (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={thickness}
                  strokeDasharray={dash}
                  strokeDashoffset={arcOffset}
                  strokeLinecap="butt"
                  pointerEvents="none"
                />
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
    </div>
  );
}
