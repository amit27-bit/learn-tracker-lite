export type BarDatum = { label: string; value: number; held: number };

export function BarChart({ data }: { data: BarDatum[] }) {
  return (
    <div className="space-y-4">
      {data.map((d) => (
        <div key={d.label} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1">
          <span className="truncate text-sm font-medium text-foreground">{d.label}</span>
          <span className="font-display text-sm tabular-nums text-muted-foreground">
            {d.held === 0 ? "—" : `${d.value.toFixed(0)}%`}
          </span>
          <div className="col-span-2 h-3 overflow-hidden rounded-none bg-muted">
            <div
              className="h-full transition-[width] duration-500"
              style={{
                width: `${d.held === 0 ? 0 : Math.min(d.value, 100)}%`,
                background:
                  d.value >= 75
                    ? "var(--color-present)"
                    : d.value >= 60
                      ? "var(--color-awaiting)"
                      : "var(--color-absent)",
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
