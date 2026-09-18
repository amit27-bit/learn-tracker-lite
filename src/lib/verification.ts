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

const SETS = [
  {
    prompt: "books",
    yes: [
      ["📘", "blue book"],
      ["📕", "red book"],
      ["📗", "green book"],
      ["📚", "stack of books"],
    ],
    no: [
      ["🍎", "apple"],
      ["🚲", "bicycle"],
      ["🎧", "headphones"],
      ["🌧️", "rain"],
      ["🐱", "cat"],
      ["⚽", "football"],
    ],
  },
  {
    prompt: "clocks",
    yes: [
      ["⏰", "alarm clock"],
      ["🕰️", "mantel clock"],
      ["⌚", "watch"],
      ["⏱️", "stopwatch"],
    ],
    no: [
      ["🍕", "pizza"],
      ["🌵", "cactus"],
      ["🚗", "car"],
      ["🎸", "guitar"],
      ["🐟", "fish"],
      ["🧩", "puzzle"],
    ],
  },
  {
    prompt: "trees",
    yes: [
      ["🌳", "tree"],
      ["🌲", "pine tree"],
      ["🌴", "palm tree"],
      ["🎄", "fir tree"],
    ],
    no: [
      ["🔑", "key"],
      ["📱", "phone"],
      ["🍔", "burger"],
      ["🚀", "rocket"],
      ["🐻", "bear"],
      ["🎹", "piano"],
    ],
  },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function makeChallenge(): Challenge {
  const set = SETS[Math.floor(Math.random() * SETS.length)];
  const correctCount = 2 + Math.floor(Math.random() * 2); // 2 or 3
  const picked = [
    ...shuffle(set.yes)
      .slice(0, correctCount)
      .map(([glyph, label]) => ({ glyph, label, correct: true })),
    ...shuffle(set.no)
      .slice(0, 9 - correctCount)
      .map(([glyph, label]) => ({ glyph, label, correct: false })),
  ];
  return {
    prompt: set.prompt,
    tiles: shuffle(picked).map((t, id) => ({ id, ...t })),
  };
}
