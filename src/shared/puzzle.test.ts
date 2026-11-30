import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, buildPuzzle, replay, type Op, type Puzzle, type Step } from './puzzle.ts';

const ops: Op[] = ['+', '-', '*', '/'];
const solve = (pool: number[], steps: Step[], target: number): Step[] | null => {
  if (pool.includes(target)) return steps;
  if (steps.length >= 4) return null;
  for (let i = 0; i < pool.length; i++)
    for (let j = 0; j < pool.length; j++) {
      if (i === j) continue;
      for (const op of ops) {
        const r = apply(pool[i] as number, pool[j] as number, op);
        if (r === null) continue;
        const next = pool.filter((_, k) => k !== i && k !== j);
        next.push(r);
        const s = solve(next, [...steps, { a: i, b: j, op }], target);
        if (s) return s;
      }
    }
  return null;
};

test('every day is solvable and deterministic, solution replays', () => {
  for (let d = 0; d < 60; d++) {
    const day = new Date(Date.parse('2026-12-01') + d * 86400000).toISOString().slice(0, 10);
    const p: Puzzle = buildPuzzle(day);
    assert.deepEqual(p, buildPuzzle(day));
    const sol = solve(p.numbers, [], p.target);
    assert.ok(sol, `no solution for ${day}`);
    const r = replay(p, sol ?? []);
    assert.ok(r.ok && r.reached);
  }
});

test('invalid steps rejected', () => {
  const p = buildPuzzle('2026-12-01');
  assert.equal(replay(p, [{ a: 0, b: 0, op: '+' }]).ok, false);
  assert.equal(replay(p, []).ok, false);
});
