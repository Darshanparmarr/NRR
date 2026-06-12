// Friendly scoreboard-style innings input: Runs, Overs + Balls, Wickets,
// Match Overs (with T20/ODI presets), and an "All out" toggle.
import React from 'react';
import { Field, NumberInput, Select, Checkbox } from './ui.jsx';

const fieldError = (errors, field) => {
  const e = errors.find((x) => x.field === field);
  return e ? e.message : undefined;
};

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
    if (Number(w) === 10) patch.allOut = true; // auto: all 10 down = all out
    set(patch);
  };

  const wicketsTen = Number(value.wickets) === 10;
  const oversErr = fieldError(errors, 'overs');

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Team header band */}
      <div className={`flex items-center gap-2 px-4 py-2.5 ${accent.band} text-white`}>
        <span className="text-base">🏏</span>
        <h3 className="font-semibold tracking-tight">{title}</h3>
      </div>

      <div className="space-y-4 p-4">
        {/* Runs + Wickets — the headline score */}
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

        {/* Overs + Balls — split so there's no O.B confusion */}
        <div>
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Overs Played
          </span>
          <div className="mt-1 grid grid-cols-2 gap-3">
            <div>
              <NumberInput
                value={value.oversWhole}
                min="0"
                placeholder="Overs"
                error={oversErr}
                onChange={(e) => set({ oversWhole: e.target.value })}
              />
              <span className="mt-1 block text-[11px] text-slate-400">
                completed overs
              </span>
            </div>
            <div>
              <Select
                value={value.balls}
                error={oversErr}
                onChange={(e) => set({ balls: e.target.value })}
              >
                {[0, 1, 2, 3, 4, 5].map((b) => (
                  <option key={b} value={String(b)}>
                    {b} {b === 1 ? 'ball' : 'balls'}
                  </option>
                ))}
              </Select>
              <span className="mt-1 block text-[11px] text-slate-400">
                extra balls (0–5)
              </span>
            </div>
          </div>
          {oversErr && (
            <span className="mt-1 block text-xs font-medium text-red-600">
              {oversErr}
            </span>
          )}
        </div>

        {/* Match Overs with quick presets */}
        <Field label="Match Overs (full overs per side)" error={fieldError(errors, 'allotted')}>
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
                  className={`rounded-md px-2.5 py-2 text-xs font-semibold transition ${
                    String(value.matchOvers) === p.value
                      ? 'bg-pitch-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </Field>

        {/* All out toggle */}
        <div className="rounded-lg bg-amber-50 px-3 py-2">
          <Checkbox
            label={
              wicketsTen
                ? 'All out (auto — 10 wickets). Full match overs are used.'
                : 'All out before time? (then full match overs count)'
            }
            checked={!!value.allOut}
            disabled={wicketsTen}
            onChange={(e) => set({ allOut: e.target.checked })}
          />
        </div>
      </div>
    </div>
  );
}
