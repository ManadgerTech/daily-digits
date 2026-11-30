import { reddit } from '@devvit/web/server';
import { buildPuzzle, todayKey } from '../../shared/puzzle';

export const createPost = async () => {
  const p = buildPuzzle(todayKey());
  return await reddit.submitCustomPost({
    title: `Daily Digits #${p.number}: reach ${p.target}`,
  });
};
