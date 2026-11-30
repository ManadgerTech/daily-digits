import './index.css';

import { requestExpandedMode } from '@devvit/web/client';
import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { InitResponse } from '../shared/api';

export const Splash = () => {
  const [init, setInit] = useState<InitResponse | null>(null);
  useEffect(() => {
    void fetch('/api/init')
      .then((r) => r.json() as Promise<InitResponse>)
      .then(setInit);
  }, []);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white p-4 dark:bg-gray-900">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
        Daily Digits {init ? `#${init.puzzle.number}` : ''}
      </h1>
      <p className="text-gray-600 dark:text-gray-300">Reach the target with five numbers.</p>
      <div className="rounded-xl bg-[#d93900] px-6 py-2 text-4xl font-bold text-white">
        {init ? init.puzzle.target : '…'}
      </div>
      {init && init.streak > 0 && <p className="text-sm text-gray-600 dark:text-gray-300">🔥 {init.streak} day streak</p>}
      <button
        className="rounded-full bg-[#d93900] px-6 py-2 text-white"
        onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}
      >
        {init?.solved ? 'See leaderboard' : 'Play today'}
      </button>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);
