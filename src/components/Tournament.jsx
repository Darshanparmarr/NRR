// Mode 2 — Tournament / Points Table with live aggregate NRR.
import React, { useMemo, useState, useRef } from 'react';
import InningsForm from './InningsForm.jsx';
import {
  Card,
  SectionTitle,
  Field,
  TextInput,
  Select,
  Button,
  NRRValue,
} from './ui.jsx';
import {
  tournamentNRR,
  validateInnings,
  formatNRR,
  DEFAULT_POINTS,
} from '../nrr.js';
import { blankInnings, toCalc, toValidate, oversString, fromLegacy } from '../innings.js';

const uid = () =>
  typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2)}-${Date.now()}`;

const ACCENT_A = { band: 'bg-gradient-to-r from-pitch-700 to-pitch-600', dot: 'bg-pitch-500' };
const ACCENT_B = { band: 'bg-gradient-to-r from-sky-700 to-sky-600', dot: 'bg-sky-500' };

const STATUSES = ['Completed', 'No Result', 'Abandoned'];

export default function Tournament({ state, setState }) {
  const { teams, matches, points } = state;
  const fileRef = useRef(null);

  const standings = useMemo(() => {
    // Matches store the friendly UI shape; convert to the calc shape on the fly.
    const calcMatches = matches.map((m) => ({
      ...m,
      inningsA: toCalc(m.inningsA),
      inningsB: toCalc(m.inningsB),
    }));
    return tournamentNRR(teams, calcMatches, points);
  }, [teams, matches, points]);

  const teamName = (id) => teams.find((t) => t.id === id)?.name ?? '—';

  // ---- team management -------------------------------------------------
  const [newTeam, setNewTeam] = useState('');
  const addTeam = () => {
    const name = newTeam.trim();
    if (!name) return;
    if (teams.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
      setNewTeam('');
      return;
    }
    setState({ ...state, teams: [...teams, { id: uid(), name }] });
    setNewTeam('');
  };
  const removeTeam = (id) => {
    setState({
      ...state,
      teams: teams.filter((t) => t.id !== id),
      // Drop matches involving the removed team.
      matches: matches.filter((m) => m.teamA !== id && m.teamB !== id),
    });
  };

  // ---- export / import -------------------------------------------------
  const exportJSON = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'tournament.json';
    a.click();
    URL.revokeObjectURL(url);
  };
  const importJSON = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (!Array.isArray(data.teams) || !Array.isArray(data.matches)) {
          throw new Error('Missing teams/matches arrays');
        }
        setState({
          teams: data.teams,
          matches: data.matches.map((m) => ({
            ...m,
            inningsA: fromLegacy(m.inningsA),
            inningsB: fromLegacy(m.inningsB),
          })),
          points: { ...DEFAULT_POINTS, ...(data.points || {}) },
        });
      } catch (err) {
        alert(`Could not import file: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Teams */}
        <Card className="p-5">
          <SectionTitle sub="Add the teams competing in the tournament.">
            Teams
          </SectionTitle>
          <div className="flex gap-2">
            <TextInput
              value={newTeam}
              placeholder="Team name"
              onChange={(e) => setNewTeam(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTeam()}
            />
            <Button onClick={addTeam} className="shrink-0">
              Add
            </Button>
          </div>
          {teams.length === 0 ? (
            <p className="mt-4 text-sm text-slate-400">No teams yet.</p>
          ) : (
            <ul className="mt-4 space-y-1.5">
              {teams.map((t) => (
                <li
                  key={t.id}
                  className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-sm"
                >
                  <span className="font-medium text-slate-700">{t.name}</span>
                  <button
                    onClick={() => removeTeam(t.id)}
                    className="text-xs text-red-500 hover:text-red-700"
                    title="Remove team and its matches"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Points config + data IO */}
        <Card className="p-5">
          <SectionTitle sub="Points awarded per outcome.">Scoring</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['win', 'Win'],
              ['loss', 'Loss'],
              ['tie', 'Tie'],
              ['noResult', 'No Result'],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <TextInput
                  type="number"
                  value={points[key]}
                  className="font-mono"
                  onChange={(e) =>
                    setState({
                      ...state,
                      points: { ...points, [key]: Number(e.target.value) },
                    })
                  }
                />
              </Field>
            ))}
          </div>
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" onClick={exportJSON} className="flex-1">
              Export JSON
            </Button>
            <Button
              variant="secondary"
              onClick={() => fileRef.current?.click()}
              className="flex-1"
            >
              Import JSON
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={importJSON}
            />
          </div>
        </Card>

        {/* Add match */}
        <AddMatch
          teams={teams}
          onAdd={(match) => setState({ ...state, matches: [...matches, match] })}
        />
      </div>

      {/* Points table */}
      <Card className="overflow-hidden">
        <div className="border-b border-pitch-100 p-5">
          <SectionTitle sub="Cumulative (aggregate) NRR across all completed matches — sorted by points, then NRR.">
            Points Table
          </SectionTitle>
        </div>
        <PointsTable standings={standings} hasMatches={matches.length > 0} />
      </Card>

      {/* Matches list */}
      <Card className="p-5">
        <SectionTitle sub="Edit results or remove matches — the table recomputes live.">
          Matches ({matches.length})
        </SectionTitle>
        <MatchList
          matches={matches}
          teamName={teamName}
          onDelete={(id) =>
            setState({ ...state, matches: matches.filter((m) => m.id !== id) })
          }
          onUpdate={(updated) =>
            setState({
              ...state,
              matches: matches.map((m) => (m.id === updated.id ? updated : m)),
            })
          }
          teams={teams}
        />
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
function PointsTable({ standings, hasMatches }) {
  if (standings.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-slate-400">
        Add teams to build the points table.
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-pitch-700 text-left text-xs uppercase tracking-wide text-white">
            <th className="px-4 py-3">#</th>
            <th className="px-4 py-3">Team</th>
            <th className="px-3 py-3 text-center">P</th>
            <th className="px-3 py-3 text-center">W</th>
            <th className="px-3 py-3 text-center">L</th>
            <th className="px-3 py-3 text-center">T</th>
            <th className="px-3 py-3 text-center">NR</th>
            <th className="px-3 py-3 text-center font-bold">Pts</th>
            <th className="px-4 py-3 text-right">NRR</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr
              key={s.teamId}
              className={`border-b border-slate-100 ${
                i % 2 ? 'bg-slate-50/60' : 'bg-white'
              } hover:bg-pitch-50`}
            >
              <td className="px-4 py-3 text-slate-400">{i + 1}</td>
              <td className="px-4 py-3 font-semibold text-slate-800">{s.name}</td>
              <td className="px-3 py-3 text-center font-mono tabular-nums">{s.played}</td>
              <td className="px-3 py-3 text-center font-mono tabular-nums">{s.won}</td>
              <td className="px-3 py-3 text-center font-mono tabular-nums">{s.lost}</td>
              <td className="px-3 py-3 text-center font-mono tabular-nums">{s.tied}</td>
              <td className="px-3 py-3 text-center font-mono tabular-nums">{s.noResult}</td>
              <td className="px-3 py-3 text-center font-mono font-bold tabular-nums text-pitch-800">
                {s.points}
              </td>
              <td className="px-4 py-3 text-right">
                <NRRValue value={s.nrr} formatted={formatNRR(s.nrr)} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!hasMatches && (
        <p className="p-4 text-center text-xs text-slate-400">
          No matches recorded yet — all NRR values are “–”.
        </p>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
function AddMatch({ teams, onAdd }) {
  const [form, setForm] = useState(() => freshForm());

  function freshForm() {
    return {
      teamA: '',
      teamB: '',
      status: 'Completed',
      result: '',
      inningsA: blankInnings(),
      inningsB: blankInnings(),
    };
  }

  const errorsA =
    form.status === 'Completed' ? validateInnings(toValidate(form.inningsA)) : [];
  const errorsB =
    form.status === 'Completed' ? validateInnings(toValidate(form.inningsB)) : [];

  const teamsChosen =
    form.teamA && form.teamB && form.teamA !== form.teamB;
  const resultValid =
    form.status !== 'Completed' || form.result !== '';
  const canAdd =
    teamsChosen && resultValid && errorsA.length === 0 && errorsB.length === 0;

  const submit = () => {
    if (!canAdd) return;
    onAdd({
      id: uid(),
      teamA: form.teamA,
      teamB: form.teamB,
      status: form.status,
      result: form.status === 'Completed' ? form.result : null,
      inningsA: form.inningsA,
      inningsB: form.inningsB,
    });
    setForm(freshForm());
  };

  return (
    <Card className="p-5 lg:col-span-3">
      <SectionTitle sub="Pick two teams, enter both innings, set the status and result.">
        Add Match
      </SectionTitle>

      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Team A">
          <Select
            value={form.teamA}
            onChange={(e) => setForm({ ...form, teamA: e.target.value })}
          >
            <option value="">Select…</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Team B">
          <Select
            value={form.teamB}
            onChange={(e) => setForm({ ...form, teamB: e.target.value })}
          >
            <option value="">Select…</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Match status">
          <Select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value, result: '' })}
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {form.teamA && form.teamB && form.teamA === form.teamB && (
        <p className="mt-2 text-xs font-medium text-red-600">
          Team A and Team B must be different.
        </p>
      )}

      {form.status === 'Completed' && (
        <>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <InningsForm
              title={teamLabel(teams, form.teamA, 'Team A')}
              accent={ACCENT_A}
              value={form.inningsA}
              errors={errorsA}
              onChange={(v) => setForm({ ...form, inningsA: v })}
            />
            <InningsForm
              title={teamLabel(teams, form.teamB, 'Team B')}
              accent={ACCENT_B}
              value={form.inningsB}
              errors={errorsB}
              onChange={(v) => setForm({ ...form, inningsB: v })}
            />
          </div>

          <div className="mt-4 max-w-xs">
            <Field label="Result">
              <Select
                value={form.result}
                onChange={(e) => setForm({ ...form, result: e.target.value })}
              >
                <option value="">Select winner…</option>
                {form.teamA && (
                  <option value={form.teamA}>
                    {teamLabel(teams, form.teamA)} won
                  </option>
                )}
                {form.teamB && (
                  <option value={form.teamB}>
                    {teamLabel(teams, form.teamB)} won
                  </option>
                )}
                <option value="Tie">Tie</option>
              </Select>
            </Field>
          </div>
        </>
      )}

      <div className="mt-4">
        <Button onClick={submit} disabled={!canAdd}>
          Add match
        </Button>
        {!canAdd && teamsChosen && form.status === 'Completed' && (
          <span className="ml-3 text-xs text-slate-400">
            Fix innings inputs and pick a result to add.
          </span>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
function MatchList({ matches, teamName, onDelete, onUpdate, teams }) {
  if (matches.length === 0) {
    return <p className="text-sm text-slate-400">No matches added yet.</p>;
  }
  return (
    <ul className="space-y-2">
      {matches.map((m) => (
        <MatchRow
          key={m.id}
          match={m}
          teamName={teamName}
          teams={teams}
          onDelete={() => onDelete(m.id)}
          onUpdate={onUpdate}
        />
      ))}
    </ul>
  );
}

function MatchRow({ match, teamName, teams, onDelete, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(match);

  const errorsA =
    draft.status === 'Completed' ? validateInnings(toValidate(draft.inningsA)) : [];
  const errorsB =
    draft.status === 'Completed' ? validateInnings(toValidate(draft.inningsB)) : [];
  const canSave =
    (draft.status !== 'Completed' || draft.result) &&
    errorsA.length === 0 &&
    errorsB.length === 0;

  const summary =
    match.status === 'Completed'
      ? `${match.inningsA.runs}/${match.inningsA.wickets || 0} (${oversString(match.inningsA) || 0}) — ${match.inningsB.runs}/${match.inningsB.wickets || 0} (${oversString(match.inningsB) || 0})`
      : match.status;

  const resultLabel =
    match.status !== 'Completed'
      ? match.status
      : match.result === 'Tie'
      ? 'Tie'
      : `${teamName(match.result)} won`;

  if (!editing) {
    return (
      <li className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-4 py-3">
        <div>
          <div className="font-medium text-slate-700">
            {teamName(match.teamA)} <span className="text-slate-400">vs</span>{' '}
            {teamName(match.teamB)}
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-500">{summary}</div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
              match.status === 'Completed'
                ? 'bg-pitch-100 text-pitch-800'
                : 'bg-amber-100 text-amber-800'
            }`}
          >
            {resultLabel}
          </span>
          <button
            onClick={() => {
              setDraft(match);
              setEditing(true);
            }}
            className="text-xs font-medium text-pitch-700 hover:text-pitch-900"
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="text-xs font-medium text-red-500 hover:text-red-700"
          >
            Delete
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="rounded-lg border border-pitch-300 bg-pitch-50/40 p-4">
      <div className="mb-3 font-medium text-slate-700">
        {teamName(match.teamA)} vs {teamName(match.teamB)}
      </div>
      <div className="mb-3 max-w-xs">
        <Field label="Match status">
          <Select
            value={draft.status}
            onChange={(e) =>
              setDraft({ ...draft, status: e.target.value, result: '' })
            }
          >
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {draft.status === 'Completed' && (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <InningsForm
              title={teamName(match.teamA)}
              accent={ACCENT_A}
              value={draft.inningsA}
              errors={errorsA}
              onChange={(v) => setDraft({ ...draft, inningsA: v })}
            />
            <InningsForm
              title={teamName(match.teamB)}
              accent={ACCENT_B}
              value={draft.inningsB}
              errors={errorsB}
              onChange={(v) => setDraft({ ...draft, inningsB: v })}
            />
          </div>
          <div className="mt-3 max-w-xs">
            <Field label="Result">
              <Select
                value={draft.result || ''}
                onChange={(e) => setDraft({ ...draft, result: e.target.value })}
              >
                <option value="">Select winner…</option>
                <option value={match.teamA}>{teamName(match.teamA)} won</option>
                <option value={match.teamB}>{teamName(match.teamB)} won</option>
                <option value="Tie">Tie</option>
              </Select>
            </Field>
          </div>
        </>
      )}

      <div className="mt-4 flex gap-2">
        <Button
          disabled={!canSave}
          onClick={() => {
            onUpdate({
              ...draft,
              result: draft.status === 'Completed' ? draft.result : null,
            });
            setEditing(false);
          }}
        >
          Save
        </Button>
        <Button variant="ghost" onClick={() => setEditing(false)}>
          Cancel
        </Button>
      </div>
    </li>
  );
}

// ---------------------------------------------------------------------------
function teamLabel(teams, id, fallback = '') {
  return teams.find((t) => t.id === id)?.name ?? fallback;
}
