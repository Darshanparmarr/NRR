// Scoreboard-style innings editor: Runs, Wickets, Overs + tap-a-ball picker,
// Match Overs presets, and an animated all-out toggle (the bails fly off!).
import React from 'react';
import { Field, NumberInput, Checkbox } from './ui.jsx';
import { StumpsIcon, BatIcon } from '../assets.jsx';
import { oversString } from '../innings.js';

const fieldError = (errors, field) =>
  errors.find((x) => x.field === field)?.message;

const PRESETS = [
  { label: 'T20', value: '20' },
  { label: 'ODI', value: '50' },
  { label: 'T10', value: '10' },
];

export default function InningsForm({ title, accent, value, onChange, errors = [] }) {
  const set = (patch) => onChange({ ...value, ...patch });

  const handleWickets = (e) => {
    const w = e.target.value;
    const patch = { wickets: w };
    if (Number(w) === 10) patch.allOut = true; // all 10 down = all out, automatically
    set(patch);
  };

  const wicketsTen = Number(value.wickets) === 10;
  const oversErr = fieldError(errors, 'overs');

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
      {/* Team band with a live score preview */}
      <div className={`flex items-center justify-between gap-2 px-4 py-2.5 text-white ${accent.band}`}>
        <div className="flex min-w-0 items-center gap-2">
          <BatIcon className="h-5 w-5 shrink-0 drop-shadow" />
          <h3 className="truncate font-semibold tracking-tight">{title}</h3>
        </div>
        <span className="led shrink-0 rounded-md bg-black/25 px-2 py-0.5 text-sm font-semibold">
          {value.runs || 0}/{value.wickets || 0}{' '}
          <span className="opacity-75">({oversString(value) || '0'} ov)</span>
        </span>
      </div>

      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Runs" error={fieldError(errors, 'runs')}>
            <NumberInput
              value={value.runs}
              min="0"
              placeholder="e.g. 187"
              error={fieldError(errors, 'runs')}
              onChange={(e) => set({ runs: e.target.value })}
            />
          </Field>
          <Field label="Wickets" error={fieldError(errors, 'wickets')}>
            <NumberInput
              value={value.wickets}
              min="0"
              max="10"
              placeholder="0 – 10"
              error={fieldError(errors, 'wickets')}
              onChange={handleWickets}
            />
          </Field>
        </div>

        {/* Overs + tap-a-ball picker */}
        <div>
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Overs played
          </span>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <div className="w-24">
              <NumberInput
                value={value.oversWhole}
                min="0"
                placeholder="Overs"
                error={oversErr}
                onChange={(e) => set({ oversWhole: e.target.value })}
              />
            </div>
            <div className="flex items-center gap-1.5">
              {[0, 1, 2, 3, 4, 5].map((b) => {
                const active = String(value.balls || '0') === String(b);
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => set({ balls: String(b) })}
                    aria-pressed={active}
                    title={`${b} ball${b === 1 ? '' : 's'} of the next over`}
                    className={`h-9 w-9 rounded-full text-sm font-bold transition ${
                      active
                        ? 'scale-110 bg-leather-500 text-white shadow ring-2 ring-leather-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {b}
                  </button>
                );
              })}
            </div>
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            Completed overs, plus balls of the unfinished over — just tap a ball.
          </p>
          {oversErr && (
            <p className="mt-1 text-xs font-medium text-red-600">{oversErr}</p>
          )}
        </div>

        {/* Match overs with quick presets */}
        <Field label="Match overs (full quota per side)" error={fieldError(errors, 'allotted')}>
          <div className="flex items-center gap-2">
            <NumberInput
              value={value.matchOvers}
              min="1"
              placeholder="e.g. 50"
              error={fieldError(errors, 'allotted')}
              onChange={(e) => set({ matchOvers: e.target.value })}
              className="flex-1"
            />
            <div className="flex gap-1">
              {PRESETS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => set({ matchOvers: p.value })}
                  className={`rounded-lg px-2.5 py-2 text-xs font-bold transition ${
                    String(value.matchOvers) === p.value
                      ? 'bg-pitch-600 text-white shadow'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </Field>

        {/* All out — the stumps take the hit */}
        <div
          className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition ${
            value.allOut
              ? 'border-amber-300 bg-amber-100/80'
              : 'border-amber-100 bg-amber-50'
          }`}
        >
          <Checkbox
            label={
              wicketsTen
                ? 'All out (auto — 10 wickets). Full match overs count.'
                : 'All out early? Full match overs will count.'
            }
            checked={!!value.allOut}
            disabled={wicketsTen}
            onChange={(e) => set({ allOut: e.target.checked })}
          />
          <StumpsIcon broken={!!value.allOut} className="h-9 w-9 shrink-0" />
        </div>
      </div>
    </div>
  );
}
