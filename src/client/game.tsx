import './index.css';

import { StrictMode, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { showToast } from '@devvit/web/client';
import type { Entry, InitResponse, ShareResponse, SubmitResponse } from '../shared/api';
import { apply, type Op, type Step } from '../shared/puzzle';

const OPS: { op: Op; label: string }[] = [
  { op: '+', label: '+' },
  { op: '-', label: '−' },
  { op: '*', label: '×' },
  { op: '/', label: '÷' },
];

const Board = ({ rows }: { rows: Entry[] }) => (
  <ol className="w-full max-w-sm text-sm text-gray-800 dark:text-gray-200">
    {rows.length === 0 && <li className="text-center opacity-70">No solves yet. Be first!</li>}
    {rows.map((r, i) => (
      <li key={r.user} className="flex justify-between border-b border-gray-200 py-1 dark:border-gray-700">
        <span>
          {i + 1}. u/{r.user}
        </span>
        <span>
          {r.steps} steps · {r.seconds}s
        </span>
      </li>
    ))}
  </ol>
);

export const App = () => {
  const [init, setInit] = useState<InitResponse | null>(null);
  const [pool, setPool] = useState<number[]>([]);
  const [steps, setSteps] = useState<Step[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [done, setDone] = useState<SubmitResponse | null>(null);
  const [shared, setShared] = useState(false);
  const [now, setNow] = useState(0);
  const [begun, setBegun] = useState(0);
  const start = useRef(0);

  useEffect(() => {
    void fetch('/api/init')
      .then((r) => r.json() as Promise<InitResponse>)
      .then((d) => {
        setInit(d);
        setPool(d.puzzle.numbers);
        start.current = Date.now();
        setBegun(start.current);
      });
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const reset = useCallback(() => {
    if (!init) return;
    setPool(init.puzzle.numbers);
    setSteps([]);
    setSel(null);
    setOp(null);
  }, [init]);

  const undo = () => {
    if (!init || done || steps.length === 0) return;
    let p = [...init.puzzle.numbers];
    const kept = steps.slice(0, -1);
    for (const st of kept) {
      const x = p[st.a];
      const y = p[st.b];
      if (x === undefined || y === undefined) return;
      const r = apply(x, y, st.op);
      if (r === null) return;
      p = p.filter((_, k) => k !== st.a && k !== st.b);
      p.push(r);
    }
    setPool(p);
    setSteps(kept);
    setSel(null);
    setOp(null);
  };

  const share = async () => {
    const res = await fetch('/api/share', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const d = (await res.json()) as ShareResponse;
    if (d.ok) setShared(true);
    showToast(d.message);
  };

  const submit = useCallback(async (s: Step[]) => {
    const seconds = Math.round((Date.now() - start.current) / 1000);
    const res = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ steps: s, seconds }),
    });
    const d = (await res.json()) as SubmitResponse;
    setDone(d);
    showToast(d.message);
  }, []);

  const pick = (i: number) => {
    if (done || !init) return;
    if (sel === null || op === null) {
      setSel(i);
      return;
    }
    if (i === sel) return;
    const x = pool[sel];
    const y = pool[i];
    if (x === undefined || y === undefined) return;
    const r = apply(x, y, op);
    if (r === null) {
      showToast('That move is not allowed (whole positive numbers only).');
      return;
    }
    const step: Step = { a: sel, b: i, op };
    const next = pool.filter((_, k) => k !== sel && k !== i);
    next.push(r);
    const nextSteps = [...steps, step];
    setPool(next);
    setSteps(nextSteps);
    setSel(null);
    setOp(null);
    if (next.includes(init.puzzle.target)) void submit(nextSteps);
  };

  if (!init) return <div className="p-6 text-center">Loading…</div>;
  const secs = begun ? Math.max(0, Math.round((now - begun) / 1000)) : 0;
  const lb = done?.leaderboard ?? init.leaderboard;
  const stuck = !done && steps.length >= 4;
  const log: string[] = [];
  {
    let p = [...init.puzzle.numbers];
    for (const st of steps) {
      const x = p[st.a];
      const y = p[st.b];
      if (x === undefined || y === undefined) break;
      const r = apply(x, y, st.op);
      if (r === null) break;
      const sym = OPS.find((o) => o.op === st.op)?.label ?? st.op;
      log.push(`${x} ${sym} ${y} = ${r}`);
      p = p.filter((_, k) => k !== st.a && k !== st.b);
      p.push(r);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center gap-4 bg-white p-4 text-gray-900 dark:bg-gray-900 dark:text-gray-100">
      <h1 className="text-xl font-bold">Daily Digits #{init.puzzle.number}</h1>
      <p className="text-sm opacity-80">
        Combine the numbers with + − × ÷ to make the target. Whole positive numbers only.
      </p>
      <div className="rounded-xl bg-[#d93900] px-6 py-2 text-4xl font-bold text-white">
        {init.puzzle.target}
      </div>
      <div className="text-sm">
        🔥 Streak {done?.streak ?? init.streak} · ⏱ {done || init.solved ? '' : `${secs}s`}
        {init.solved && !done ? ` · Already solved (${init.best?.steps} steps)` : ''}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {pool.map((n, i) => (
          <button
            key={`${i}-${n}`}
            onClick={() => pick(i)}
            className={`h-16 w-16 rounded-lg text-2xl font-semibold ${
              sel === i ? 'bg-[#d93900] text-white' : 'bg-[#e5ebee] text-gray-900'
            } ${n === init.puzzle.target ? 'ring-4 ring-green-500' : ''}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex gap-2">
        {OPS.map((o) => (
          <button
            key={o.op}
            onClick={() => setOp(o.op)}
            className={`h-12 w-12 rounded-full text-2xl ${
              op === o.op ? 'bg-[#d93900] text-white' : 'bg-[#e5ebee] text-gray-900'
            }`}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className="text-xs opacity-70">Tap a number, an operator, then a second number.</p>
      {!done && (
        <div className="flex gap-2">
          <button onClick={undo} className="rounded-full bg-gray-300 px-4 py-1 text-sm text-gray-900">
            Undo
          </button>
          <button onClick={reset} className="rounded-full bg-gray-300 px-4 py-1 text-sm text-gray-900">
            Reset
          </button>
        </div>
      )}
      {log.length > 0 && (
        <ul className="text-sm opacity-90">
          {log.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      )}
      {stuck && <p className="text-sm text-red-600">Out of moves. Reset and try another route.</p>}
      {done && (
        <p className="text-lg font-semibold">{done.accepted ? `🎉 ${done.message}` : done.message}</p>
      )}
      {done?.accepted && !shared && (
        <button onClick={() => void share()} className="rounded-full bg-[#d93900] px-5 py-2 text-white">
          Share my result as a comment
        </button>
      )}
      <h2 className="mt-2 font-semibold">Today&apos;s leaderboard</h2>
      <Board rows={lb} />
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
