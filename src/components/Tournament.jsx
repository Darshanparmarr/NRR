// Mode 2 — Tournament / Points Table with live aggregate NRR.
import React, { useMemo, useState, useRef } from 'react';
import InningsForm from './InningsForm.jsx';
import {
  Card,
  SectionTitle,
  Field,
  TextInput,
  NumberInput,
  Select,
  Button,
  ACCENTS,
  TeamBadge,
} from './ui.jsx';
import { BallIcon, BatIcon, TrophyIcon, EmptyNets } from '../assets.jsx';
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

const STATUSES = ['Completed', 'No Result', 'Abandoned'];

export default function Tournament({ state, setState }) {
  const { teams, matches, points } = state;
  const fileRef = useRef(null);

  const standings = useMemo(() => {
    // Matches store the friendly UI shape; convert to the calc shape on the
    // fly. Completed matches with unparsable innings (e.g. from a hand-edited
    // import file) are skipped rather than crashing the whole table.
    const calcMatches = matches
      .filter(
        (m) =>
          m.status !== 'Completed' ||
          (validateInnings(toValidate(m.inningsA)).length === 0 &&
            validateInnings(toValidate(m.inningsB)).length === 0)
      )
      .map((m) => ({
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
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Teams */}
        <Card className="p-5">
          <div className="flex items-start gap-2.5">
            <BatIcon className="mt-0.5 h-7 w-7 shrink-0" />
            <SectionTitle sub="Every great rivalry starts with a squad list.">
              Teams
            </SectionTitle>
          </div>
          <div className="flex gap-2">
            <TextInput
              value={newTeam}
              placeholder="e.g. Mumbai Mavericks"
              aria-label="New team name"
              onChange={(e) => setNewTeam(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addTeam()}
            />
            <Button onClick={addTeam} className="shrink-0">
              Add team
            </Button>
          </div>
          {teams.length === 0 ? (
            <div className="mt-5 flex flex-col items-center gap-1 pb-2 text-center">
              <EmptyNets className="h-20 w-auto" />
              <p className="text-sm font-medium text-slate-500">
                The dressing room is empty
              </p>
              <p className="text-xs text-slate-400">
                Add your first team and get the season under way!
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-1.5">
              {teams.map((t) => (
                <li
                  key={t.id}
                  className="group flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-sm transition hover:border-pitch-200 hover:bg-pitch-50"
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <TeamBadge name={t.name} className="h-7 w-7 text-[10px]" />
                    <span className="truncate font-semibold text-slate-700">
                      {t.name}
                    </span>
                  </span>
                  <button
                    onClick={() => removeTeam(t.id)}
                    className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-red-500 transition hover:bg-red-50 hover:text-red-700"
                    title="Remove team and its matches"
                    aria-label={`Remove ${t.name} and its matches`}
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
          <div className="flex items-start gap-2.5">
            <BallIcon className="mt-0.5 h-7 w-7 shrink-0" />
            <SectionTitle sub="Points per outcome — tune them to your league's rules.">
              Scoring
            </SectionTitle>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ['win', 'Win'],
              ['loss', 'Loss'],
              ['tie', 'Tie'],
              ['noResult', 'No Result'],
            ].map(([key, label]) => (
              <Field key={key} label={label}>
                <NumberInput
                  value={points[key]}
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
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Take the whole tournament with you — scorebook included.
          </p>
        </Card>
      </div>

      {/* Add match */}
      <AddMatch
        teams={teams}
        onAdd={(match) => setState({ ...state, matches: [...matches, match] })}
      />

      {/* Points table */}
      <Card className="overflow-hidden">
        <div className="border-b border-pitch-100 p-5 pb-1">
          <div className="flex items-start gap-3">
            <TrophyIcon className="mt-0.5 h-9 w-9 shrink-0 animate-glow-pulse" />
            <SectionTitle sub="Cumulative (aggregate) NRR across all completed matches — sorted by points, then NRR.">
              Points Table
            </SectionTitle>
          </div>
        </div>
        <PointsTable standings={standings} hasMatches={matches.length > 0} />
      </Card>

      {/* Matches list */}
      <Card className="p-5">
        <SectionTitle sub="Edit results or remove matches — the table recomputes live. Howzat!">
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
        />
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------------------
/** NRR rendered as a tinted pill: green positive, red negative, slate null/0. */
function NRRPill({ value }) {
  const finite = value !== null && value !== undefined && Number.isFinite(value);
  const tone = !finite
    ? 'bg-slate-100 text-slate-400'
    : value > 0
    ? 'bg-pitch-100 text-pitch-800'
    : value < 0
    ? 'bg-red-100 text-red-700'
    : 'bg-slate-100 text-slate-600';
  return (
    <span
      className={`inline-block min-w-[4.5rem] rounded-full px-2.5 py-1 text-center font-score text-xs font-bold tabular-nums ${tone}`}
    >
      {formatNRR(value)}
    </span>
  );
}

/** Medal-style rank chips: gold, silver, bronze, then plain. */
const RANK_CHIPS = [
  'bg-gradient-to-b from-gold-200 to-gold-500 text-night-900 shadow-sm',
  'bg-gradient-to-b from-slate-100 to-slate-300 text-slate-700 shadow-sm',
  'bg-gradient-to-b from-orange-200 to-orange-400 text-orange-900 shadow-sm',
];

function PointsTable({ standings, hasMatches }) {
  if (standings.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 p-10 text-center">
        <EmptyNets className="h-24 w-auto" />
        <p className="text-sm font-medium text-slate-500">
          No teams in the competition yet.
        </p>
        <p className="text-xs text-slate-400">
          Add a couple of squads above — the trophy polishes itself in the meantime.
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b-2 border-gold-400 bg-night-900 text-left text-[11px] uppercase tracking-wider text-pitch-100/90">
            <th className="px-4 py-3 font-semibold">#</th>
            <th className="px-4 py-3 font-semibold">Team</th>
            <th className="px-3 py-3 text-center font-semibold">P</th>
            <th className="px-3 py-3 text-center font-semibold">W</th>
            <th className="px-3 py-3 text-center font-semibold">L</th>
            <th className="px-3 py-3 text-center font-semibold">T</th>
            <th className="px-3 py-3 text-center font-semibold">NR</th>
            <th className="px-3 py-3 text-center font-bold text-gold-300">Pts</th>
            <th className="px-4 py-3 text-right font-semibold">NRR</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr
              key={s.teamId}
              className={`border-b border-slate-100 ${
                i % 2 ? 'bg-slate-50/60' : 'bg-white'
              } transition-colors hover:bg-pitch-50`}
            >
              <td className="px-4 py-3">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full font-score text-xs font-bold ${
                    RANK_CHIPS[i] || 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {i + 1}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-2.5">
                  <TeamBadge name={s.name} className="h-7 w-7 text-[10px]" />
                  <span className="font-semibold text-slate-800">{s.name}</span>
                  {i === 0 && hasMatches && (
                    <TrophyIcon className="h-4 w-4 shrink-0" />
                  )}
                </span>
              </td>
              <td className="px-3 py-3 text-center font-score tabular-nums">{s.played}</td>
              <td className="px-3 py-3 text-center font-score tabular-nums">{s.won}</td>
              <td className="px-3 py-3 text-center font-score tabular-nums">{s.lost}</td>
              <td className="px-3 py-3 text-center font-score tabular-nums">{s.tied}</td>
              <td className="px-3 py-3 text-center font-score tabular-nums">{s.noResult}</td>
              <td className="px-3 py-3 text-center font-score text-base font-bold tabular-nums text-pitch-800">
                {s.points}
              </td>
              <td className="px-4 py-3 text-right">
                <NRRPill value={s.nrr} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!hasMatches && (
        <p className="p-4 text-center text-xs text-slate-400">
          No matches recorded yet — every NRR is still “–”. The season starts with
          the first ball!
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
    <Card className="p-5">
      <div className="flex items-start gap-2.5">
        <TrophyIcon className="mt-0.5 h-7 w-7 shrink-0" />
        <SectionTitle sub="Pick two teams, punch in both innings, set the status and call the result.">
          Add Match
        </SectionTitle>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Field label="Team A">
          <Select
            value={form.teamA}
            onChange={(e) => setForm({ ...form, teamA: e.target.value, result: '' })}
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
            onChange={(e) => setForm({ ...form, teamB: e.target.value, result: '' })}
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
          Team A and Team B must be different — a team can't play itself!
        </p>
      )}

      {form.status === 'Completed' && (
        <>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <InningsForm
              title={teamLabel(teams, form.teamA, 'Team A')}
              accent={ACCENTS.a}
              value={form.inningsA}
              errors={errorsA}
              onChange={(v) => setForm({ ...form, inningsA: v })}
            />
            <InningsForm
              title={teamLabel(teams, form.teamB, 'Team B')}
              accent={ACCENTS.b}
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

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={submit} disabled={!canAdd}>
          Add match
        </Button>
        {!canAdd && teamsChosen && form.status === 'Completed' && (
          <span className="text-xs text-slate-400">
            Almost there — fix the innings inputs and pick a result to add.
          </span>
        )}
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
function MatchList({ matches, teamName, onDelete, onUpdate }) {
  if (matches.length === 0) {
    return (
      <div className="flex flex-col items-center gap-1 py-8 text-center">
        <EmptyNets className="h-24 w-auto" />
        <p className="text-sm font-medium text-slate-500">
          No matches yet — the toss is still in the air!
        </p>
        <p className="text-xs text-slate-400">
          Add a match above and watch the points table come alive.
        </p>
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {matches.map((m) => (
        <MatchRow
          key={m.id}
          match={m}
          teamName={teamName}
          onDelete={() => onDelete(m.id)}
          onUpdate={onUpdate}
        />
      ))}
    </ul>
  );
}

function MatchRow({ match, teamName, onDelete, onUpdate }) {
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
      <li className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-pitch-200 hover:bg-pitch-50/40">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex shrink-0 -space-x-2">
            <TeamBadge
              name={teamName(match.teamA)}
              className="h-9 w-9 text-xs ring-2 ring-white"
            />
            <TeamBadge
              name={teamName(match.teamB)}
              className="h-9 w-9 text-xs ring-2 ring-white"
            />
          </span>
          <div className="min-w-0">
            <div className="truncate font-semibold text-slate-800">
              {teamName(match.teamA)}{' '}
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                vs
              </span>{' '}
              {teamName(match.teamB)}
            </div>
            <div className="mt-0.5 font-score text-xs tabular-nums text-slate-500">
              {summary}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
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
            className="rounded-lg px-2 py-1 text-xs font-semibold text-pitch-700 transition hover:bg-pitch-100 hover:text-pitch-900"
            aria-label={`Edit match ${teamName(match.teamA)} vs ${teamName(match.teamB)}`}
          >
            Edit
          </button>
          <button
            onClick={onDelete}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-red-500 transition hover:bg-red-50 hover:text-red-700"
            aria-label={`Delete match ${teamName(match.teamA)} vs ${teamName(match.teamB)}`}
          >
            Delete
          </button>
        </div>
      </li>
    );
  }

  return (
    <li className="rounded-xl border border-pitch-300 bg-pitch-50/40 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex shrink-0 -space-x-2">
          <TeamBadge
            name={teamName(match.teamA)}
            className="h-8 w-8 text-[10px] ring-2 ring-white"
          />
          <TeamBadge
            name={teamName(match.teamB)}
            className="h-8 w-8 text-[10px] ring-2 ring-white"
          />
        </span>
        <span className="font-semibold text-slate-800">
          {teamName(match.teamA)}{' '}
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            vs
          </span>{' '}
          {teamName(match.teamB)}
        </span>
        <span className="rounded-full bg-gold-200 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-night-900">
          Editing
        </span>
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
              accent={ACCENTS.a}
              value={draft.inningsA}
              errors={errorsA}
              onChange={(v) => setDraft({ ...draft, inningsA: v })}
            />
            <InningsForm
              title={teamName(match.teamB)}
              accent={ACCENTS.b}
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
