const KEY = "attendance.verified.v1";

function readAll(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function isVerified(userId: string): boolean {
  return readAll()[userId] === true;
}

export function markVerified(userId: string) {
  if (typeof window === "undefined") return;
  const all = readAll();
  all[userId] = true;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export type Challenge = {
  prompt: string;
  tiles: { id: number; glyph: string; label: string; correct: boolean }[];
};

type Item = { glyph: string; label: string };
type ChallengeSet = { prompt: string; yes: Item[]; no: Item[] };

const item = (glyph: string, label: string): Item => ({ glyph, label });

const SETS: ChallengeSet[] = [
  {
    prompt: "books",
    yes: [
      item("📘", "blue book"),
      item("📕", "red book"),
      item("📗", "green book"),
      item("📚", "stack of books"),
    ],
    no: [
      item("🍎", "apple"),
      item("🚲", "bicycle"),
      item("🎧", "headphones"),
      item("🌧️", "rain"),
      item("🐱", "cat"),
      item("⚽", "football"),
    ],
  },
  {
    prompt: "clocks",
    yes: [
      item("⏰", "alarm clock"),
      item("🕰️", "mantel clock"),
      item("⌚", "watch"),
      item("⏱️", "stopwatch"),
    ],
    no: [
      item("🍕", "pizza"),
      item("🌵", "cactus"),
      item("🚗", "car"),
      item("🎸", "guitar"),
      item("🐟", "fish"),
      item("🧩", "puzzle"),
    ],
  },
  {
    prompt: "trees",
    yes: [
      item("🌳", "tree"),
      item("🌲", "pine tree"),
      item("🌴", "palm tree"),
      item("🎄", "fir tree"),
    ],
    no: [
      item("🔑", "key"),
      item("📱", "phone"),
      item("🍔", "burger"),
      item("🚀", "rocket"),
      item("🐻", "bear"),
      item("🎹", "piano"),
    ],
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const a = copy[i] as T;
    const b = copy[j] as T;
    copy[i] = b;
    copy[j] = a;
  }
  return copy;
}

export function makeChallenge(): Challenge {
  const set = SETS[Math.floor(Math.random() * SETS.length)] as ChallengeSet;
  const correctCount = 2 + Math.floor(Math.random() * 2); // 2 or 3
  const picked = [
    ...shuffle(set.yes)
      .slice(0, correctCount)
      .map((i) => ({ ...i, correct: true })),
    ...shuffle(set.no)
      .slice(0, 9 - correctCount)
      .map((i) => ({ ...i, correct: false })),
  ];
  return {
    prompt: set.prompt,
    tiles: shuffle(picked).map((t, id) => ({ id, ...t })),
  };
}

