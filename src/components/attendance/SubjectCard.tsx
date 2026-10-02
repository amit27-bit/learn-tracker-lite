import { Check, ChevronDown, Clock, Minus, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { useState } from "react";

import { RingChart } from "./RingChart";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { totals, type Category, type Subject } from "@/lib/attendance";

const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  present: { label: "Present", color: "var(--color-present)" },
  absent: { label: "Absent", color: "var(--color-absent)" },
  awaiting: { label: "Awaiting", color: "var(--color-warning)" },
};

const timeFormat = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

/** Formats a timestamp for a datetime-local input value. */
function toLocalInputValue(at: number): string {
  const d = new Date(at);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const CATEGORIES: { key: Category; label: string; color: string; icon: typeof Check }[] = [
  { key: "present", label: "Present", color: "var(--color-present)", icon: Check },
  { key: "absent", label: "Absent", color: "var(--color-absent)", icon: X },
  { key: "awaiting", label: "Awaiting", color: "var(--color-warning)", icon: Clock },
];

export function SubjectCard({
  subject,
  onAdjust,
  onSet,
  onRename,
  onReset,
  onRemove,
  onRemoveLog,
  onEditLog,
  onSetLogCategory,
}: {
  subject: Subject;
  onAdjust: (id: string, category: Category, delta: number) => void;
  onSet: (id: string, category: Category, value: number) => void;
  onRename: (id: string, name: string) => void;
  onReset: (id: string) => void;
  onRemove: (id: string) => void;
  onRemoveLog: (id: string, logId: string) => void;
  onEditLog: (id: string, logId: string, at: number) => void;
  onSetLogCategory: (id: string, logId: string, category: Category) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [editingLogId, setEditingLogId] = useState<string | null>(null);
  const { held, percentage } = totals(subject);

  return (
    <article className="panel group relative flex flex-col gap-5 border border-border bg-card p-5 transition-colors hover:border-foreground/25 sm:p-6">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {editing ? (
            <Input
              autoFocus
              value={subject.name}
              onChange={(e) => onRename(subject.id, e.target.value)}
              onBlur={() => setEditing(false)}
              onKeyDown={(e) => e.key === "Enter" && setEditing(false)}
              className="rounded-none font-display text-base"
              aria-label="Subject name"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-left font-display text-lg leading-tight font-semibold text-foreground underline-offset-4 hover:underline"
            >
              {subject.name || "Untitled subject"}
            </button>
          )}
          <p className="mt-1 text-xs tracking-[0.14em] text-muted-foreground uppercase">
            {held} classes held
          </p>
        </div>
        <div className="flex shrink-0 gap-1 opacity-60 transition-opacity group-hover:opacity-100">
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-none"
            aria-label={`Reset ${subject.name}`}
            onClick={() => onReset(subject.id)}
          >
            <RotateCcw className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 rounded-none text-destructive"
            aria-label={`Delete ${subject.name}`}
            onClick={() => onRemove(subject.id)}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      </header>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
        <RingChart
          size={148}
          thickness={16}
          centerLabel={held === 0 ? "—" : `${Math.round(percentage)}%`}
          centerSub="ATTENDED"
          slices={[
            { value: subject.present, color: "var(--color-present)", label: "Present" },
            { value: subject.absent, color: "var(--color-absent)", label: "Absent" },
            { value: subject.awaiting, color: "var(--color-warning)", label: "Awaiting" },
          ]}
        />

        <div className="w-full flex-1 space-y-2">
          {CATEGORIES.map(({ key, label, color, icon: Icon }) => (
            <div
              key={key}
              className="flex items-center gap-2 border border-border bg-surface/70 px-3 py-2"
            >
              <span
                className="inline-flex size-6 items-center justify-center"
                style={{ backgroundColor: color }}
                aria-hidden
              >
                <Icon className="size-3.5 text-background" />
              </span>
              <span className="flex-1 text-sm font-medium">{label}</span>
              <Button
                variant="outline"
                size="icon"
                className="size-7 rounded-none"
                aria-label={`Decrease ${label} for ${subject.name}`}
                onClick={() => onAdjust(subject.id, key, -1)}
              >
                <Minus className="size-3.5" />
              </Button>
              <Input
                inputMode="numeric"
                value={subject[key]}
                onChange={(e) => onSet(subject.id, key, parseInt(e.target.value || "0", 10))}
                className="h-7 w-14 rounded-none px-1 text-center font-display tabular-nums"
                aria-label={`${label} count for ${subject.name}`}
              />
              <Button
                variant="outline"
                size="icon"
                className="size-7 rounded-none"
                aria-label={`Increase ${label} for ${subject.name}`}
                onClick={() => onAdjust(subject.id, key, 1)}
              >
                <Plus className="size-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <button
          type="button"
          onClick={() => setShowLogs((v) => !v)}
          aria-expanded={showLogs}
          className="flex w-full items-center justify-between gap-2 text-xs tracking-[0.14em] text-muted-foreground uppercase transition-colors hover:text-foreground"
        >
          <span>Activity log · {subject.logs.length}</span>
          <ChevronDown
            className={`size-4 transition-transform ${showLogs ? "rotate-180" : ""}`}
            aria-hidden
          />
        </button>

        {showLogs && (
          <ul className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
            {subject.logs.length === 0 && (
              <li className="text-sm text-muted-foreground">No entries yet.</li>
            )}
            {[...subject.logs]
              .sort((a, b) => b.at - a.at)
              .map((log) => (
                <li
                  key={log.id}
                  className="flex items-center gap-2 border border-border bg-surface/70 px-3 py-1.5"
                >
                  <span
                    className="size-2.5 shrink-0"
                    style={{ backgroundColor: CATEGORY_META[log.category].color }}
                    aria-hidden
                  />
                  <select
                    value={log.category}
                    onChange={(e) => onSetLogCategory(subject.id, log.id, e.target.value as Category)}
                    title="Change status"
                    className="shrink-0 cursor-pointer border border-border bg-background px-1 py-0.5 text-sm font-medium text-foreground"
                    aria-label={`Status for entry in ${subject.name}`}
                  >
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="awaiting">Awaiting</option>
                  </select>
                  {editingLogId === log.id ? (
                    <Input
                      type="datetime-local"
                      autoFocus
                      defaultValue={toLocalInputValue(log.at)}
                      onChange={(e) => {
                        const t = new Date(e.target.value).getTime();
                        if (Number.isFinite(t)) onEditLog(subject.id, log.id, t);
                      }}
                      onBlur={() => setEditingLogId(null)}
                      onKeyDown={(e) => e.key === "Enter" && setEditingLogId(null)}
                      className="h-6 w-40 rounded-none px-1 text-right text-xs tabular-nums"
                      aria-label={`Edit date for ${CATEGORY_META[log.category].label} entry in ${subject.name}`}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setEditingLogId(log.id)}
                      title="Edit date"
                      className="flex flex-1 items-center justify-end gap-1.5 truncate text-right text-xs tabular-nums text-muted-foreground transition-colors hover:text-foreground"
                      aria-label={`Edit date, currently ${timeFormat.format(new Date(log.at))}`}
                    >
                      {timeFormat.format(new Date(log.at))}
                      <Pencil className="size-3 opacity-50" aria-hidden />
                    </button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-6 shrink-0 rounded-none text-destructive"
                    aria-label={`Delete ${CATEGORY_META[log.category].label} entry for ${subject.name}`}
                    onClick={() => onRemoveLog(subject.id, log.id)}
                  >
                    <X className="size-3.5" />
                  </Button>
                </li>
              ))}
          </ul>
        )}
      </div>
    </article>
  );
}
