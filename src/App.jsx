import React, { useEffect, useState } from 'react';
import SingleMatch from './components/SingleMatch.jsx';
import Tournament from './components/Tournament.jsx';
import History from './components/History.jsx';
import { DEFAULT_POINTS } from './nrr.js';
import { blankInnings, fromLegacy } from './innings.js';
import { loadState, saveState, loadHistory, saveHistory } from './storage.js';
import { BallIcon, TrophyIcon, ClockIcon, StadiumHero } from './assets.jsx';

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;

const TABS = [
  { id: 'single', label: 'Single Match', Icon: BallIcon },
  { id: 'tournament', label: 'Tournament', Icon: TrophyIcon },
  { id: 'history', label: 'History', Icon: ClockIcon },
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
      ...defaultTournament(),
      ...t,
      points: { ...DEFAULT_POINTS, ...(t.points || {}) },
      matches: (t.matches || []).map((m) => ({
        ...m,
        inningsA: fromLegacy(m.inningsA),
        inningsB: fromLegacy(m.inningsB),
      })),
    };
  });
  const [history, setHistory] = useState(() =>
    loadHistory().map((h) => ({
      ...h,
      inningsA: fromLegacy(h.inningsA),
      inningsB: fromLegacy(h.inningsB),
    }))
  );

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
      inningsA: fromLegacy(h.inningsA),
      inningsB: fromLegacy(h.inningsB),
    });
    setTab('single');
  };

  return (
    <div className="flex min-h-screen flex-col">
      {/* Hero header — night match under the floodlights */}
      <header className="relative overflow-hidden bg-gradient-to-b from-night-950 via-night-900 to-pitch-800 text-white">
        <StadiumHero className="pointer-events-none absolute inset-x-0 bottom-0 h-full w-full opacity-30" />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-night-950/30 to-transparent"
          aria-hidden="true"
        />
        <div className="relative mx-auto max-w-6xl px-4 pb-12 pt-9 sm:pb-16 sm:pt-12">
          <div className="flex items-start gap-4">
            <BallIcon className="mt-1 h-10 w-10 shrink-0 animate-ball-bounce drop-shadow-lg sm:h-12 sm:w-12" />
            <div>
              <h1 className="text-2xl font-extrabold tracking-tight drop-shadow sm:text-3xl">
                Cricket NRR Calculator
              </h1>
              <p className="mt-1 max-w-xl text-sm text-pitch-100/90 sm:text-base">
                Net Run Rate without the headache — the umpire&apos;s finger never
                goes up on your maths.
              </p>
            </div>
          </div>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-night-950/60 px-3.5 py-1.5 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 animate-glow-pulse rounded-full bg-gold-300" aria-hidden="true" />
            <span className="led led-dim text-[11px] sm:text-xs">
              NRR = (runs scored &divide; overs faced) &minus; (runs conceded &divide; overs bowled)
            </span>
          </div>
        </div>
      </header>

      {/* Sticky tab bar */}
      <nav
        aria-label="Calculator sections"
        className="sticky top-0 z-20 border-b border-pitch-100 bg-white/85 shadow-sm backdrop-blur"
      >
        <div className="mx-auto flex max-w-6xl gap-1.5 overflow-x-auto px-2 py-2 sm:gap-2 sm:px-4">
          {TABS.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold outline-none transition focus-visible:ring-2 focus-visible:ring-pitch-300 sm:px-4 ${
                  active
                    ? 'bg-pitch-600 text-white shadow-glow'
                    : 'text-slate-600 hover:bg-pitch-50 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" />
                {label}
                {id === 'history' && history.length > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-px font-score text-xs font-bold tabular-nums ${
                      active ? 'bg-gold-300 text-night-900' : 'bg-gold-200 text-night-800'
                    }`}
                    aria-label={`${history.length} saved ${history.length === 1 ? 'match' : 'matches'}`}
                  >
                    {history.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* key={tab} replays each Card's rise-in animation on tab switch */}
      <main key={tab} className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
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

      {/* Scoreboard footer strip */}
      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-2">
        <div className="scoreboard flex flex-col items-center gap-1.5 px-4 py-3.5 text-center sm:flex-row sm:justify-between sm:gap-4 sm:text-left">
          <p className="led led-dim text-[11px] sm:text-xs">
            NRR = (runs scored &divide; overs faced) &minus; (runs conceded &divide; overs bowled)
          </p>
          <p className="led led-dim text-[11px] opacity-80 sm:text-xs">
            Scores stay on your device and walk back to the pavilion after 8 hours.
          </p>
        </div>
      </footer>
    </div>
  );
}
