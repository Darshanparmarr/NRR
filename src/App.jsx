import React, { useEffect, useState } from 'react';
import SingleMatch from './components/SingleMatch.jsx';
import Tournament from './components/Tournament.jsx';
import History from './components/History.jsx';
import { DEFAULT_POINTS } from './nrr.js';
import { blankInnings, fromLegacy } from './innings.js';
import { loadState, saveState, loadHistory, saveHistory } from './storage.js';

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;

const TABS = [
  { id: 'single', label: 'Single Match', icon: '🏏' },
  { id: 'tournament', label: 'Tournament', icon: '🏆' },
  { id: 'history', label: 'History', icon: '🕓' },
];

const defaultSingle = () => ({
  teamAName: 'Team A',
  teamBName: 'Team B',
  inningsA: blankInnings(),
  inningsB: blankInnings(),
});

const defaultTournament = () => ({
  teams: [],
  matches: [],
  points: { ...DEFAULT_POINTS },
});

export default function App() {
  const [tab, setTab] = useState('single');

  // Persisted (8-hour window) state, restored on first render.
  // fromLegacy() migrates any older-shaped innings to the new Overs+Balls form.
  const [singleState, setSingleState] = useState(() => {
    const s = loadState('single', defaultSingle());
    return { ...s, inningsA: fromLegacy(s.inningsA), inningsB: fromLegacy(s.inningsB) };
  });
  const [tournamentState, setTournamentState] = useState(() => {
    const t = loadState('tournament', defaultTournament());
    return {
      ...t,
      matches: (t.matches || []).map((m) => ({
        ...m,
        inningsA: fromLegacy(m.inningsA),
        inningsB: fromLegacy(m.inningsB),
      })),
    };
  });
  const [history, setHistory] = useState(() => loadHistory());

  useEffect(() => saveState('single', singleState), [singleState]);
  useEffect(() => saveState('tournament', tournamentState), [tournamentState]);
  useEffect(() => saveHistory(history), [history]);

  const addHistory = (entry) =>
    setHistory((prev) => [{ id: uid(), timestamp: Date.now(), ...entry }, ...prev].slice(0, 50));
  const deleteHistory = (id) => setHistory((prev) => prev.filter((h) => h.id !== id));
  const clearHistory = () => setHistory([]);

  const loadFromHistory = (h) => {
    setSingleState({
      teamAName: h.teamAName,
      teamBName: h.teamBName,
      inningsA: h.inningsA,
      inningsB: h.inningsB,
    });
    setTab('single');
  };

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-br from-pitch-800 via-pitch-700 to-pitch-600 text-white">
        <div className="pointer-events-none absolute inset-0 opacity-10">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full border-[10px] border-white" />
          <div className="absolute right-24 top-6 h-24 w-24 rounded-full border-[6px] border-white" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-7">
          <div className="flex items-center gap-3">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-2xl shadow-inner">
              🏏
            </span>
            <div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">
                Cricket Run Rate Calculator
              </h1>
              <p className="text-sm text-pitch-100">
                Simple, accurate Net Run Rate for matches &amp; tournaments
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Sticky tab bar */}
      <nav className="sticky top-0 z-20 border-b border-pitch-100 bg-white/90 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl gap-1 px-2 sm:px-4">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex items-center gap-1.5 px-3 py-3 text-sm font-medium transition sm:px-4 ${
                tab === t.id ? 'text-pitch-700' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{t.icon}</span>
              {t.label}
              {t.id === 'history' && history.length > 0 && (
                <span className="ml-0.5 rounded-full bg-pitch-100 px-1.5 text-xs font-semibold text-pitch-700">
                  {history.length}
                </span>
              )}
              {tab === t.id && (
                <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-pitch-600" />
              )}
            </button>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tab === 'single' && (
          <SingleMatch
            state={singleState}
            setState={setSingleState}
            onSaveHistory={addHistory}
          />
        )}
        {tab === 'tournament' && (
          <Tournament state={tournamentState} setState={setTournamentState} />
        )}
        {tab === 'history' && (
          <History
            history={history}
            onLoad={loadFromHistory}
            onDelete={deleteHistory}
            onClear={clearHistory}
          />
        )}
      </main>

      <footer className="mx-auto max-w-6xl px-4 py-8 text-center text-xs text-slate-400">
        Net Run Rate = (runs scored ÷ overs faced) − (runs conceded ÷ overs bowled).
        Super Overs and no-result matches are excluded. Everything is saved only on
        your device and auto-clears after 8 hours.
      </footer>
    </div>
  );
}
