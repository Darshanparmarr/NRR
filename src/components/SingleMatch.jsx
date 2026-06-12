// Mode 1 — Single Match NRR with a real LED stadium scoreboard for the result.
import React, { useMemo, useState } from 'react';
import InningsForm from './InningsForm.jsx';
import {
  Card,
  SectionTitle,
  Field,
  TextInput,
  Button,
  ACCENTS,
  TeamBadge,
  ConfettiBurst,
} from './ui.jsx';
import { BallIcon, TrophyIcon, EmptyNets } from '../assets.jsx';
import { validateInnings, matchNRR, formatNRR } from '../nrr.js';
import { blankInnings, toCalc, toValidate, oversString } from '../innings.js';

/**
 * Commentary-box verdict derived from Team A's NRR. Pure: same input, same
 * line. Mirrored for negatives — whoever ends up positive gets the praise.
 */
function verdictLine(nrrA, nameA, nameB) {
  if (nrrA === null || nrrA === undefined || !Number.isFinite(nrrA)) return null;
  if (nrrA === 0) return 'Dead even. Rare! Not a blade of grass between them.';
  const winner = nrrA > 0 ? nameA : nameB;
  const m = Math.abs(nrrA);
  if (m >= 2) return `Absolute demolition by ${winner}! 💥`;
  if (m >= 1) return `Commanding performance from ${winner}! 🔥`;
  if (m >= 0.3) return `Solid win for ${winner} 👏`;
  return `${winner} edged it — nail-biter! 😅`;
}

/** LED tone class for an NRR value on the dark scoreboard. */
function ledTone(nrr) {
  if (nrr === null || nrr === undefined || !Number.isFinite(nrr)) return 'led-dim';
  if (nrr > 0) return 'led-green';
  if (nrr < 0) return 'led-red';
  return 'led-dim';
}

export default function SingleMatch({ state, setState, onSaveHistory }) {
  const { teamAName, teamBName, inningsA, inningsB } = state;
  const [saved, setSaved] = useState(false);
  const [confetti, setConfetti] = useState(0);

  const errorsA = useMemo(() => validateInnings(toValidate(inningsA)), [inningsA]);
  const errorsB = useMemo(() => validateInnings(toValidate(inningsB)), [inningsB]);

  const result = useMemo(() => {
    if (errorsA.length || errorsB.length) return null;
    try {
      return matchNRR(toCalc(inningsA), toCalc(inningsB));
    } catch {
      return null;
    }
  }, [inningsA, inningsB, errorsA, errorsB]);

  const patch = (key, val) => {
    setSaved(false);
    setState({ ...state, [key]: val });
  };

  const saveToHistory = () => {
    if (!result) return;
    onSaveHistory({
      teamAName: teamAName || 'Team A',
      teamBName: teamBName || 'Team B',
      inningsA,
      inningsB,
      nrrA: result.teamA.nrr,
      nrrB: result.teamB.nrr,
    });
    setSaved(true);
    setConfetti((n) => n + 1);
  };

  const clearScores = () => {
    setSaved(false);
    setState({
      ...state,
      inningsA: blankInnings(inningsA.matchOvers),
      inningsB: blankInnings(inningsB.matchOvers),
    });
  };

  const nameA = teamAName || 'Team A';
  const nameB = teamBName || 'Team B';
  const hasErrors = errorsA.length > 0 || errorsB.length > 0;
  const verdict = result ? verdictLine(result.teamA.nrr, nameA, nameB) : null;

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* ───────────────────────── Left: the scorecard ───────────────────────── */}
      <Card className="p-5 lg:col-span-3">
        <SectionTitle sub="Fill in both teams' scores. Overs and balls are entered separately — no confusing decimals.">
          Match Scorecard
        </SectionTitle>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="Team A name">
            <div className="flex items-center gap-2">
              <TeamBadge name={nameA} className="h-9 w-9 text-xs" />
              <TextInput
                value={teamAName}
                placeholder="Team A"
                aria-label="Team A name"
                onChange={(e) => patch('teamAName', e.target.value)}
              />
            </div>
          </Field>
          <Field label="Team B name">
            <div className="flex items-center gap-2">
              <TeamBadge name={nameB} className="h-9 w-9 text-xs" />
              <TextInput
                value={teamBName}
                placeholder="Team B"
                aria-label="Team B name"
                onChange={(e) => patch('teamBName', e.target.value)}
              />
            </div>
          </Field>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <InningsForm
            title={nameA}
            accent={ACCENTS.a}
            value={inningsA}
            errors={errorsA}
            onChange={(v) => patch('inningsA', v)}
          />
          <InningsForm
            title={nameB}
            accent={ACCENTS.b}
            value={inningsB}
            errors={errorsB}
            onChange={(v) => patch('inningsB', v)}
          />
        </div>

        <button
          type="button"
          onClick={clearScores}
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-leather-600"
        >
          ↺ Clear scores — fresh pitch, fresh start
        </button>
      </Card>

      {/* ───────────────────────── Right: the big screen ───────────────────────── */}
      <Card className="p-5 lg:col-span-2">
        <SectionTitle sub="One team's NRR is exactly the opposite of the other's — umpire's word is final.">
          The Big Screen
        </SectionTitle>

        <div className="space-y-4">
          {/* LED stadium scoreboard */}
          <div className="scoreboard p-4">
            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-2.5">
              <span className="led led-gold text-xs font-bold uppercase tracking-[0.3em]">
                Net Run Rate
              </span>
              <BallIcon
                className={`h-4 w-4 ${result ? 'animate-spin-slow' : 'opacity-50'}`}
              />
            </div>

            <ScoreboardRow name={nameA} nrr={result ? result.teamA.nrr : null} />

            <div className="my-1 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-white/10" />
              <span className="led led-dim text-[10px] font-bold uppercase tracking-[0.3em]">
                vs
              </span>
              <span className="h-px flex-1 bg-white/10" />
            </div>

            <ScoreboardRow name={nameB} nrr={result ? result.teamB.nrr : null} />
          </div>

          {!result ? (
            /* Empty / error placeholder — the board stays dim until then */
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-pitch-200 bg-pitch-50/60 px-5 py-6 text-center">
              <EmptyNets className="h-24 w-auto" />
              <p className="text-sm font-medium text-slate-500">
                {hasErrors
                  ? '⚠️ Third umpire says: fix the highlighted inputs to light up the board.'
                  : '🏏 The toss is still in the air — fill in both innings and the board lights up.'}
              </p>
            </div>
          ) : (
            <>
              {/* Verdict banner — commentary box says... */}
              {verdict && (
                <div
                  key={verdict}
                  role="status"
                  className="flex animate-pop-in items-center gap-2.5 rounded-xl border border-gold-300/60 bg-gold-200/30 px-4 py-2.5 text-sm font-semibold text-amber-900"
                >
                  <TrophyIcon className="h-6 w-6 shrink-0" />
                  <span>{verdict}</span>
                </div>
              )}

              {/* The full working, for the scorers in the crowd */}
              <details className="group rounded-xl border border-slate-200 bg-slate-50/70 open:bg-white">
                <summary className="cursor-pointer select-none rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:text-pitch-700">
                  Show the working 📋
                </summary>
                <div className="space-y-4 border-t border-slate-200 px-4 py-3">
                  <WorkingTeam
                    name={nameA}
                    accent={ACCENTS.a}
                    innings={inningsA}
                    data={result.teamA}
                    concededRuns={result.teamB.runs}
                    concededOvers={result.teamB.decimalOvers}
                  />
                  <WorkingTeam
                    name={nameB}
                    accent={ACCENTS.b}
                    innings={inningsB}
                    data={result.teamB}
                    concededRuns={result.teamA.runs}
                    concededOvers={result.teamA.decimalOvers}
                  />
                </div>
              </details>

              {/* Save — with confetti, because every save deserves a crowd */}
              <div className="relative">
                <ConfettiBurst burst={confetti} />
                <Button
                  onClick={saveToHistory}
                  variant={saved ? 'secondary' : 'primary'}
                  className="w-full"
                  disabled={saved}
                >
                  {saved ? 'In the history books! ✓' : '💾 Save to History'}
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}

/** One LED line on the scoreboard: badge + name on the left, big NRR right. */
function ScoreboardRow({ name, nrr }) {
  const formatted = formatNRR(nrr);
  return (
    <div className="flex items-center justify-between gap-3 px-1 py-2">
      <div className="flex min-w-0 items-center gap-2.5">
        <TeamBadge name={name} className="h-8 w-8 text-xs" />
        <span className="truncate text-sm font-semibold text-white/90">{name}</span>
      </div>
      <span
        key={formatted}
        className={`led ${ledTone(nrr)} animate-pop-in text-3xl font-bold tabular-nums sm:text-4xl`}
      >
        {formatted}
      </span>
    </div>
  );
}

/** Per-team breakdown rows inside "Show the working". */
function WorkingTeam({ name, accent, innings, data, concededRuns, concededOvers }) {
  const obFaced = oversString(innings) || '0';
  return (
    <div>
      <div className="mb-1.5 flex items-center gap-2">
        <span className={`h-2.5 w-2.5 rounded-full ${accent.dot}`} />
        <span
          className={`rounded-full px-2 py-0.5 text-xs font-bold ${accent.chip}`}
        >
          {name}
        </span>
      </div>
      <dl className="space-y-1.5 text-xs text-slate-500">
        <Row label="Score">
          <span className="font-score font-semibold text-slate-700">
            {data.runs}/{innings.wickets || 0} in {obFaced} ov
          </span>
        </Row>
        <Row label="Runs conceded">
          <span className="font-score font-semibold text-slate-700">{concededRuns}</span>
        </Row>
        <Row label="Overs used (decimal)">
          <span className="font-score font-semibold text-slate-700">
            {data.decimalOvers.toFixed(2)} faced · {concededOvers.toFixed(2)} bowled
          </span>
        </Row>
        <Row label="All-out rule?">
          {data.allOutApplied ? (
            <span className="font-medium text-pitch-700">
              Yes — full {innings.matchOvers}-over quota counted
            </span>
          ) : (
            <span>No</span>
          )}
        </Row>
        <Row label="Run rate (for − against)">
          <span className="font-score font-semibold text-slate-700">
            {data.forRate !== null ? data.forRate.toFixed(3) : '–'} −{' '}
            {data.againstRate !== null ? data.againstRate.toFixed(3) : '–'}
          </span>
        </Row>
      </dl>
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt>{label}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  );
}
