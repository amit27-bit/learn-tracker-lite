import { useCallback, useEffect, useState } from "react";

export type LogEntry = {
  id: string;
  category: Category;
  at: number;
};

export type Subject = {
  id: string;
  name: string;
  present: number;
  absent: number;
  logs: LogEntry[];
};

export type Category = "present" | "absent";

const STORAGE_KEY = "attendance.subjects.v2";
const SEMESTER_KEY = "attendance.semesters.v1";
const SELECTED_KEY = "attendance.semester.selected.v1";

export const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type SemesterId = (typeof SEMESTERS)[number];
export type SemesterBundle = { semester: number; subjects: Subject[] };

const DEFAULT_NAMES = [
  "Fundamentals of Programming",
  "System and Web Basics",
  "Mathematics in AI",
  "Physics",
  "Professional Communication",
  "Problem Solving Programming",
];

export function makeDefaultSubjects(): Subject[] {
  return DEFAULT_NAMES.map((name, i) => ({
    id: `subject-${i + 1}`,
    name,
    present: 0,
    absent: 0,
    logs: [],
  }));
}

function isSubject(value: unknown): value is Subject {
  const s = value as Subject;
  return (
    !!s &&
    typeof s.id === "string" &&
    typeof s.name === "string" &&
    typeof s.present === "number" &&
    typeof s.absent === "number"
  );
}

function makeLog(category: Category): LogEntry {
  return {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    category,
    at: Date.now(),
  };
}

/** Keeps the log list consistent with a category's count. */
function syncLogs(logs: LogEntry[], category: Category, count: number): LogEntry[] {
  const current = logs.filter((l) => l.category === category);
  if (current.length === count) return logs;
  if (current.length > count) {
    const removeIds = new Set(current.slice(count).map((l) => l.id));
    return logs.filter((l) => !removeIds.has(l.id));
  }
  const additions = Array.from({ length: count - current.length }, () => makeLog(category));
  return [...logs, ...additions];
}

function normalize(s: Subject): Subject {
  const logs = Array.isArray(s.logs)
    ? s.logs.filter(
        (l): l is LogEntry =>
          !!l && typeof l.id === "string" && (l.category === "present" || l.category === "absent"),
      )
    : [];
  let next = logs;
  (["present", "absent"] as Category[]).forEach((c) => {
    next = syncLogs(next, c, s[c]);
  });
  return { ...s, logs: next };
}

export function totals(s: Subject) {
  const held = s.present + s.absent;
  const percentage = held === 0 ? 0 : (s.present / held) * 100;
  return { held, percentage };
}

export function aggregate(subjects: Subject[]): Subject {
  return subjects.reduce<Subject>(
    (acc, s) => ({
      ...acc,
      present: acc.present + s.present,
      absent: acc.absent + s.absent,
    }),
    { id: "all", name: "All subjects", present: 0, absent: 0, logs: [] },
  );
}

export function useAttendance() {
  const [subjects, setSubjects] = useState<Subject[]>(makeDefaultSubjects);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.every(isSubject) && parsed.length > 0) {
          setSubjects(parsed.map(normalize));
        }
      }
    } catch {
      /* ignore corrupted storage */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(subjects));
    } catch {
      /* storage unavailable */
    }
  }, [subjects, loaded]);

  const adjust = useCallback((id: string, category: Category, delta: number) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === id
          ? (() => {
              const value = Math.max(0, s[category] + delta);
              return { ...s, [category]: value, logs: syncLogs(s.logs, category, value) };
            })()
          : s,
      ),
    );
  }, []);

  const setCount = useCallback((id: string, category: Category, value: number) => {
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === id
          ? (() => {
              const next = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
              return { ...s, [category]: next, logs: syncLogs(s.logs, category, next) };
            })()
          : s,
      ),
    );
  }, []);

  const rename = useCallback((id: string, name: string) => {
    setSubjects((prev) => prev.map((s) => (s.id === id ? { ...s, name } : s)));
  }, []);

  const resetSubject = useCallback((id: string) => {
    setSubjects((prev) =>
      prev.map((s) => (s.id === id ? { ...s, present: 0, absent: 0, logs: [] } : s)),
    );
  }, []);

  const addSubject = useCallback(() => {
    setSubjects((prev) => [
      ...prev,
      {
        id: `subject-${Date.now()}`,
        name: "New subject",
        present: 0,
        absent: 0,
        logs: [],
      },
    ]);
  }, []);

  const removeSubject = useCallback((id: string) => {
    setSubjects((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const removeLog = useCallback((id: string, logId: string) => {
    setSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const entry = s.logs.find((l) => l.id === logId);
        if (!entry) return s;
        return {
          ...s,
          [entry.category]: Math.max(0, s[entry.category] - 1),
          logs: s.logs.filter((l) => l.id !== logId),
        };
      }),
    );
  }, []);

  const setLogDate = useCallback((id: string, logId: string, at: number) => {
    if (!Number.isFinite(at) || at <= 0) return;
    setSubjects((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, logs: s.logs.map((l) => (l.id === logId ? { ...l, at } : l)) }
          : s,
      ),
    );
  }, []);

  const resetAll = useCallback(() => setSubjects(makeDefaultSubjects()), []);

  const replaceAll = useCallback((next: Subject[]) => {
    if (!Array.isArray(next) || !next.every(isSubject)) return;
    setSubjects(next.map(normalize));
  }, []);

  return {
    subjects,
    loaded,
    adjust,
    setCount,
    rename,
    resetSubject,
    addSubject,
    removeSubject,
    removeLog,
    setLogDate,
    resetAll,
    replaceAll,
  };
}

