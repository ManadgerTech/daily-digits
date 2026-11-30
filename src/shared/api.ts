import type { Puzzle, Step } from './puzzle';

export type Entry = { user: string; steps: number; seconds: number };

export type InitResponse = {
  type: 'init';
  username: string;
  puzzle: Puzzle;
  solved: boolean;
  best?: { steps: number; seconds: number };
  streak: number;
  leaderboard: Entry[];
};

export type SubmitRequest = { steps: Step[]; seconds: number };
export type SubmitResponse = {
  type: 'submit';
  accepted: boolean;
  message: string;
  streak: number;
  leaderboard: Entry[];
};

export type ShareRequest = { steps: number; seconds: number };
export type ShareResponse = { type: 'share'; ok: boolean; message: string };
