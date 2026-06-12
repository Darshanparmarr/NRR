// History tab — saved single-match calculations as match-ticket stubs,
// kept on this device for 8 hours.
import React from 'react';
import { Card, SectionTitle, Button, NRRValue, ACCENTS, TeamBadge } from './ui.jsx';
import { ClockIcon, EmptyNets } from '../assets.jsx';
import { formatNRR } from '../nrr.js';
import { oversString } from '../innings.js';

const timeAgo = (ts) => {
  const mins = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem ? `${hrs}h ${rem}m ago` : `${hrs}h ago`;
};

const score = (innings) =>
  `${innings.runs || 0}/${innings.wickets || 0} (${oversString(innings) || 0} ov)`;

/** Ticket rail gradient — takes the winning side's colour. */
const railFor = (nrrA) => {
  if (nrrA === null || nrrA === undefined || !Number.isFinite(nrrA) || nrrA === 0) {
    return 'from-slate-300 to-slate-200';
  }
  return nrrA > 0 ? ACCENTS.a.rail : ACCENTS.b.rail;
};

export default function History({ history, onLoad, onDelete, onClear }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <SectionTitle sub="Your saved Single Match calculations — kept only on this device, and they walk back to the pavilion after 8 hours.">
          Match History
        </SectionTitle>
        {history.length > 0 && (
          <Button variant="danger" onClick={onClear}>
            Clear all
          </Button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-pitch-200 bg-pitch-50/60 px-6 py-10 text-center">
          <EmptyNets className="h-24 w-auto" />
          <p className="text-sm font-medium text-slate-500">
            No innings in the book yet.
          </p>
          <p className="max-w-sm text-xs text-slate-400">
            Head to <span className="font-semibold text-pitch-700">Single Match</span>,
            crunch an NRR, and hit{' '}
            <span className="font-semibold text-pitch-700">Save to History</span> —
            your scorebook fills up right here.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {history.map((h) => (
            <li
              key={h.id}
              className="relative overflow-hidden rounded-xl border border-slate-200 bg-white pl-2 transition hover:border-pitch-300 hover:shadow-card"
            >
              {/* Winner-coloured ticket rail */}
              <span
                className={`absolute inset-y-0 left-0 w-2 bg-gradient-to-b ${railFor(h.nrrA)}`}
                aria-hidden="true"
              />

              <div className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-slate-800">
                    <TeamBadge name={h.teamAName} className="h-6 w-6 text-[10px]" />
                    {h.teamAName}
                    <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
                      vs
                    </span>
                    <TeamBadge name={h.teamBName} className="h-6 w-6 text-[10px]" />
                    {h.teamBName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-500">
                    <ClockIcon className="h-3.5 w-3.5" />
                    {timeAgo(h.timestamp)}
                  </span>
                </div>

                {/* Perforation — it's a ticket stub, after all */}
                <div className="my-3 border-t border-dashed border-slate-300" aria-hidden="true" />

                <div className="grid gap-2 sm:grid-cols-2">
                  <TeamLine
                    name={h.teamAName}
                    dot={ACCENTS.a.dot}
                    score={score(h.inningsA)}
                    nrr={h.nrrA}
                  />
                  <TeamLine
                    name={h.teamBName}
                    dot={ACCENTS.b.dot}
                    score={score(h.inningsB)}
                    nrr={h.nrrB}
                  />
                </div>

                <div className="mt-3 flex gap-2">
                  <Button variant="secondary" onClick={() => onLoad(h)}>
                    ↪ Load into Single Match
                  </Button>
                  <Button variant="ghost" onClick={() => onDelete(h.id)}>
                    Delete
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function TeamLine({ name, dot, score, nrr }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
          <span className="truncate text-sm font-semibold text-slate-700">{name}</span>
        </div>
        <div className="ml-4 font-score text-xs font-semibold text-slate-500">{score}</div>
      </div>
      <NRRValue value={nrr} formatted={formatNRR(nrr)} className="text-base" />
    </div>
  );
}
