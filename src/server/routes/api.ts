import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import type {
  Entry,
  InitResponse,
  ShareResponse,
  SubmitRequest,
  SubmitResponse,
} from '../../shared/api';
import { buildPuzzle, replay, todayKey } from '../../shared/puzzle';

export const api = new Hono();

const lbKey = (day: string) => `lb:${day}`;
const scoreOf = (steps: number, seconds: number) => steps * 100000 + Math.min(Math.max(Math.floor(seconds), 0), 99999);

const leaderboard = async (day: string): Promise<Entry[]> => {
  const rows = await redis.zRange(lbKey(day), 0, 9, { by: 'rank' });
  return rows.map((r) => ({
    user: r.member,
    steps: Math.floor(r.score / 100000),
    seconds: r.score % 100000,
  }));
};

const yesterday = (day: string) => todayKey(new Date(Date.parse(day) - 86400000));

api.get('/init', async (c) => {
  const day = todayKey();
  const puzzle = buildPuzzle(day);
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const [score, streakRaw, last, lb] = await Promise.all([
    redis.zScore(lbKey(day), username),
    redis.get(`streak:${username}`),
    redis.get(`last:${username}`),
    leaderboard(day),
  ]);
  const streak = last === day || last === yesterday(day) ? Number(streakRaw ?? 0) : 0;
  const res: InitResponse = {
    type: 'init',
    username,
    puzzle,
    solved: score !== undefined,
    streak,
    leaderboard: lb,
  };
  if (score !== undefined) res.best = { steps: Math.floor(score / 100000), seconds: score % 100000 };
  return c.json<InitResponse>(res);
});

api.post('/submit', async (c) => {
  const body = await c.req.json<SubmitRequest>();
  const day = todayKey();
  const puzzle = buildPuzzle(day);
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const result = replay(puzzle, body.steps ?? []);
  const lb = await leaderboard(day);
  const streakRaw = Number((await redis.get(`streak:${username}`)) ?? 0);
  if (!result.ok || !result.reached) {
    return c.json<SubmitResponse>({
      type: 'submit',
      accepted: false,
      message: result.ok ? 'Target not reached.' : 'Invalid steps.',
      streak: streakRaw,
      leaderboard: lb,
    });
  }
  const seconds = Number(body.seconds) || 0;
  const existing = await redis.zScore(lbKey(day), username);
  const score = scoreOf(result.steps, seconds);
  if (existing === undefined || score < existing) {
    await redis.zAdd(lbKey(day), { member: username, score });
  }
  let streak = streakRaw;
  const last = await redis.get(`last:${username}`);
  if (last !== day) {
    streak = last === yesterday(day) ? streakRaw + 1 : 1;
    await redis.set(`streak:${username}`, String(streak));
    await redis.set(`last:${username}`, day);
  }
  return c.json<SubmitResponse>({
    type: 'submit',
    accepted: true,
    message: `Solved in ${result.steps} steps!`,
    streak,
    leaderboard: await leaderboard(day),
  });
});

api.post('/share', async (c) => {
  const day = todayKey();
  const puzzle = buildPuzzle(day);
  const username = (await reddit.getCurrentUsername()) ?? 'anonymous';
  const { postId } = context;
  const score = await redis.zScore(lbKey(day), username);
  if (!postId || score === undefined) {
    return c.json<ShareResponse>({ type: 'share', ok: false, message: 'Solve the puzzle first.' });
  }
  const key = `shared:${day}:${username}:${postId}`;
  if (await redis.get(key)) {
    return c.json<ShareResponse>({ type: 'share', ok: false, message: 'Already shared.' });
  }
  const steps = Math.floor(score / 100000);
  const secs = score % 100000;
  const streak = (await redis.get(`streak:${username}`)) ?? '1';
  await reddit.submitComment({
    id: postId as `t3_${string}`,
    text: `u/${username} solved Daily Digits #${puzzle.number} in ${steps} steps (${secs}s). Streak: ${streak} 🔥 Can you beat it?`,
  });
  await redis.set(key, '1');
  return c.json<ShareResponse>({ type: 'share', ok: true, message: 'Shared as a comment!' });
});
