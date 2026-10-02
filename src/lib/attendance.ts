import { useCallback, useEffect, useRef, useState } from "react";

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
  awaiting: number;
  logs: LogEntry[];
};

export type Category = "present" | "absent" | "awaiting";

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
    awaiting: 0,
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
          !!l && typeof l.id === "string" && (l.category === "present" || l.category === "absent" || l.category === "awaiting"),
      )
    : [];
  const base = { ...s, awaiting: typeof s.awaiting === "number" ? s.awaiting : 0 };
  let next = logs;
  (["present", "absent", "awaiting"] as Category[]).forEach((c) => {
    next = syncLogs(next, c, base[c]);
  });
  return { ...base, logs: next };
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
      awaiting: acc.awaiting + (s.awaiting ?? 0),
    }),
    { id: "all", name: "All subjects", present: 0, absent: 0, awaiting: 0, logs: [] },
  );
}

function makeEmptySemesters(): Record<number, Subject[]> {
  const map: Record<number, Subject[]> = {};
  SEMESTERS.forEach((n) => {
    map[n] = makeDefaultSubjects();
  });
  return map;
}

function readSemesters(): Record<number, Subject[]> {
  const map = makeEmptySemesters();
  try {
    const raw = localStorage.getItem(SEMESTER_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        SEMESTERS.forEach((n) => {
          const list = (parsed as Record<string, unknown>)[String(n)];
          if (Array.isArray(list) && list.every(isSubject)) map[n] = list.map(normalize);
        });
      }
      return map;
    }
    // migrate legacy single-semester data into semester 1
    const legacy = localStorage.getItem(STORAGE_KEY);
    if (legacy) {
      const parsed: unknown = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.every(isSubject) && parsed.length > 0) {
        map[1] = parsed.map(normalize);
      }
    }
  } catch {
    /* ignore corrupted storage */
  }
  return map;
}

export function useAttendance() {
  const [semesters, setSemesters] = useState<Record<number, Subject[]>>(makeEmptySemesters);
  const [semester, setSemesterState] = useState<number>(1);
  const [loaded, setLoaded] = useState(false);
  const semesterRef = useRef(1);

  const setSemester = useCallback((n: number) => {
    semesterRef.current = n;
    setSemesterState(n);
    try {
      localStorage.setItem(SELECTED_KEY, String(n));
    } catch {
      /* storage unavailable */
    }
  }, []);

  useEffect(() => {
    setSemesters(readSemesters());
    try {
      const sel = Number(localStorage.getItem(SELECTED_KEY));
      if (SEMESTERS.includes(sel as SemesterId)) {
        semesterRef.current = sel;
        setSemesterState(sel);
      }
    } catch {
      /* ignore */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(SEMESTER_KEY, JSON.stringify(semesters));
    } catch {
      /* storage unavailable */
    }
  }, [semesters, loaded]);

  const subjects = semesters[semester] ?? [];

  const setSubjects = useCallback(
    (updater: (prev: Subject[]) => Subject[]) => {
      setSemesters((prev) => {
        const n = semesterRef.current;
        return { ...prev, [n]: updater(prev[n] ?? makeDefaultSubjects()) };
      });
    },
    [],
  );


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
      prev.map((s) => (s.id === id ? { ...s, present: 0, absent: 0, awaiting: 0, logs: [] } : s)),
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
        awaiting: 0,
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

  const setLogCategory = useCallback((id: string, logId: string, category: Category) => {
    setSubjects((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const entry = s.logs.find((l) => l.id === logId);
        if (!entry || entry.category === category) return s;
        return {
          ...s,
          [entry.category]: Math.max(0, s[entry.category] - 1),
          [category]: s[category] + 1,
          logs: s.logs.map((l) => (l.id === logId ? { ...l, category } : l)),
        };
      }),
    );
  }, []);

  const resetAll = useCallback(() => setSubjects(() => makeDefaultSubjects()), [setSubjects]);

  const replaceAll = useCallback(
    (next: Subject[]) => {
      if (!Array.isArray(next) || !next.every(isSubject)) return;
      setSubjects(() => next.map(normalize));
    },
    [setSubjects],
  );

  /** Every semester, for cloud save. */
  const exportBundles = useCallback(
    (): SemesterBundle[] => SEMESTERS.map((n) => ({ semester: n, subjects: semesters[n] ?? [] })),
    [semesters],
  );

  const importBundles = useCallback((bundles: SemesterBundle[]) => {
    const map = makeEmptySemesters();
    bundles.forEach((b) => {
      if (
        b &&
        SEMESTERS.includes(b.semester as SemesterId) &&
        Array.isArray(b.subjects) &&
        b.subjects.every(isSubject)
      ) {
        map[b.semester] = b.subjects.map(normalize);
      }
    });
    setSemesters(map);
  }, []);

  return {
    subjects,
    semester,
    setSemester,
    exportBundles,
    importBundles,
    loaded,
    adjust,
    setCount,
    rename,
    resetSubject,
    addSubject,
    removeSubject,
    removeLog,
    setLogDate,
    setLogCategory,
    resetAll,
    replaceAll,
  };
}

