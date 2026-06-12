// Mode 1 — Single Match NRR with a scoreboard-style result.
import React, { useMemo, useState } from 'react';
import InningsForm from './InningsForm.jsx';
import { Card, SectionTitle, NRRValue, Button } from './ui.jsx';
import { validateInnings, matchNRR, formatNRR } from '../nrr.js';
import { blankInnings, toCalc, toValidate, oversString } from '../innings.js';

const ACCENT_A = { band: 'bg-gradient-to-r from-pitch-700 to-pitch-600', dot: 'bg-pitch-500' };
const ACCENT_B = { band: 'bg-gradient-to-r from-sky-700 to-sky-600', dot: 'bg-sky-500' };

export default function SingleMatch({ state, setState, onSaveHistory }) {
  const { teamAName, teamBName, inningsA, inningsB } = state;
  const [saved, setSaved] = useState(false);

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
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <Card className="p-5 lg:col-span-3">
        <SectionTitle sub="Fill in both teams' scores. Overs and balls are entered separately — no confusing decimals.">
          Match Scorecard
        </SectionTitle>

        <div className="mb-4 grid grid-cols-2 gap-3">
          <TeamNameInput
            label="Team A name"
            value={teamAName}
            onChange={(v) => patch('teamAName', v)}
          />
          <TeamNameInput
            label="Team B name"
            value={teamBName}
            onChange={(v) => patch('teamBName', v)}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <InningsForm
            title={teamAName || 'Team A'}
            accent={ACCENT_A}
            value={inningsA}
            errors={errorsA}
            onChange={(v) => patch('inningsA', v)}
          />
          <InningsForm
            title={teamBName || 'Team B'}
            accent={ACCENT_B}
            value={inningsB}
            errors={errorsB}
            onChange={(v) => patch('inningsB', v)}
          />
        </div>

        <button
          onClick={() => {
            setSaved(false);
            setState({
              ...state,
              inningsA: blankInnings(inningsA.matchOvers),
              inningsB: blankInnings(inningsB.matchOvers),
            });
          }}
          className="mt-4 text-sm font-medium text-slate-400 hover:text-slate-700"
        >
          ↺ Clear scores
        </button>
      </Card>

      <Card className="p-5 lg:col-span-2">
        <SectionTitle sub="One team's NRR is exactly the opposite of the other's.">
          Net Run Rate
        </SectionTitle>

        {!result ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center text-sm text-slate-500">
            {errorsA.length || errorsB.length
              ? '⚠️ Fix the highlighted inputs to see the NRR.'
              : '🏏 Enter both teams to calculate the NRR.'}
          </div>
        ) : (
          <div className="space-y-4">
            <TeamResult
              name={teamAName || 'Team A'}
              accent={ACCENT_A}
              innings={inningsA}
              data={result.teamA}
              concededRuns={Number(inningsB.runs)}
              concededOvers={result.teamB.decimalOvers}
            />
            <TeamResult
              name={teamBName || 'Team B'}
              accent={ACCENT_B}
              innings={inningsB}
              data={result.teamB}
              concededRuns={Number(inningsA.runs)}
              concededOvers={result.teamA.decimalOvers}
            />

            <Button
              onClick={saveToHistory}
              variant={saved ? 'secondary' : 'primary'}
              className="w-full"
              disabled={saved}
            >
              {saved ? '✓ Saved to History' : '💾 Save to History'}
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function TeamNameInput({ label, value, onChange }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
        {label}
      </span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium outline-none focus:border-pitch-500 focus:ring-2 focus:ring-pitch-200"
      />
    </label>
  );
}

function TeamResult({ name, accent, innings, data, concededRuns, concededOvers }) {
  const eff = data.decimalOvers;
  const obFaced = oversString(innings) || '0';
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200">
      {/* Big NRR banner */}
      <div className="flex items-center justify-between bg-slate-50 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className={`h-3 w-3 rounded-full ${accent.dot}`} />
          <span className="font-semibold text-slate-700">{name}</span>
        </div>
        <NRRValue value={data.nrr} formatted={formatNRR(data.nrr)} className="text-2xl" />
      </div>

      <dl className="space-y-1.5 px-4 py-3 text-xs text-slate-500">
        <Row label="Score">
          <span className="font-mono text-slate-700">
            {data.runs}/{innings.wickets || 0} in {obFaced} ov
          </span>
        </Row>
        <Row label="Runs conceded">
          <span className="font-mono text-slate-700">{concededRuns}</span>
        </Row>
        <Row label="Overs used (decimal)">
          <span className="font-mono text-slate-700">
            {eff.toFixed(2)} faced · {concededOvers.toFixed(2)} bowled
          </span>
        </Row>
        <Row label="All-out rule?">
          {data.allOutApplied ? (
            <span className="font-medium text-pitch-700">
              Yes — full {innings.matchOvers} overs counted
            </span>
          ) : (
            <span>No</span>
          )}
        </Row>
        <Row label="Run rate (for − against)">
          <span className="font-mono text-slate-700">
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
