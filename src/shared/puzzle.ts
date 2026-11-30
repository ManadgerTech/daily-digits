export type Op = '+' | '-' | '*' | '/';
export type Step = { a: number; b: number; op: Op };
export type Puzzle = { day: string; number: number; numbers: number[]; target: number };

export const EPOCH_DAY = '2026-11-30';

export const todayKey = (d: Date = new Date()): string => d.toISOString().slice(0, 10);

export const puzzleNumber = (day: string): number =>
  Math.floor((Date.parse(day) - Date.parse(EPOCH_DAY)) / 86400000) + 1;

const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

const rng = (seed: number) => {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

export const apply = (x: number, y: number, op: Op): number | null => {
  if (op === '+') return x + y;
  if (op === '*') return x * y;
  if (op === '-') return x - y > 0 ? x - y : null;
  return y !== 0 && x % y === 0 ? x / y : null;
};

export const buildPuzzle = (day: string): Puzzle => {
  const rand = rng(hash(`daily-digits:${day}`));
  const ops: Op[] = ['+', '-', '*', '/'];
  for (let attempt = 0; attempt < 500; attempt++) {
    const bigs = [10, 15, 20, 25];
    const numbers = [
      ...Array.from({ length: 4 }, () => 1 + Math.floor(rand() * 9)),
      bigs[Math.floor(rand() * bigs.length)] as number,
    ];
    let pool = [...numbers];
    let ok = true;
    for (let s = 0; s < 4 && ok; s++) {
      let done = false;
      for (let tries = 0; tries < 40 && !done; tries++) {
        const i = Math.floor(rand() * pool.length);
        const j = Math.floor(rand() * pool.length);
        if (i === j) continue;
        const op = ops[Math.floor(rand() * 4)] as Op;
        const r = apply(pool[i] as number, pool[j] as number, op);
        if (r === null || r > 999) continue;
        pool = pool.filter((_, k) => k !== i && k !== j);
        pool.push(r);
        done = true;
      }
      ok = done;
    }
    const target = pool[0] as number;
    if (ok && target >= 20 && target <= 300 && !numbers.includes(target)) {
      return { day, number: puzzleNumber(day), numbers, target };
    }
  }
  return { day, number: puzzleNumber(day), numbers: [3, 5, 7, 2, 10], target: 101 };
};

export type Replay = { ok: boolean; reached: boolean; steps: number; pool: number[] };

export const replay = (p: Puzzle, steps: Step[]): Replay => {
  let pool = [...p.numbers];
  if (steps.length === 0 || steps.length > 4) return { ok: false, reached: false, steps: 0, pool };
  for (const s of steps) {
    if (!Number.isInteger(s.a) || !Number.isInteger(s.b) || s.a === s.b) return { ok: false, reached: false, steps: 0, pool };
    const x = pool[s.a];
    const y = pool[s.b];
    if (x === undefined || y === undefined || !ops.includes(s.op)) return { ok: false, reached: false, steps: 0, pool };
    const r = apply(x, y, s.op);
    if (r === null) return { ok: false, reached: false, steps: 0, pool };
    pool = pool.filter((_, k) => k !== s.a && k !== s.b);
    pool.push(r);
  }
  return { ok: true, reached: pool.includes(p.target), steps: steps.length, pool };
};
const ops: string[] = ['+', '-', '*', '/'];
