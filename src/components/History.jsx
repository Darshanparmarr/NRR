// History tab — past single-match NRR calculations, kept for 8 hours.
import React from 'react';
import { Card, SectionTitle, Button, NRRValue } from './ui.jsx';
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

export default function History({ history, onLoad, onDelete, onClear }) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-4">
        <SectionTitle sub="Your saved Single Match calculations. Stored only on this device and cleared automatically after 8 hours.">
          History
        </SectionTitle>
        {history.length > 0 && (
          <Button variant="danger" onClick={onClear}>
            Clear all
          </Button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
          🕓 No saved calculations yet.
          <br />
          Go to <span className="font-medium text-pitch-700">Single Match</span>,
          calculate an NRR, and tap <span className="font-medium">Save to History</span>.
        </div>
      ) : (
        <ul className="space-y-3">
          {history.map((h) => (
            <li
              key={h.id}
              className="rounded-xl border border-slate-200 p-4 transition hover:border-pitch-300 hover:shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">
                  {h.teamAName} <span className="text-slate-400">vs</span> {h.teamBName}
                </span>
                <span className="text-xs text-slate-400">{timeAgo(h.timestamp)}</span>
              </div>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <TeamLine name={h.teamAName} dot="bg-pitch-500" score={score(h.inningsA)} nrr={h.nrrA} />
                <TeamLine name={h.teamBName} dot="bg-sky-500" score={score(h.inningsB)} nrr={h.nrrB} />
              </div>

              <div className="mt-3 flex gap-2">
                <Button variant="secondary" onClick={() => onLoad(h)}>
                  ↪ Load into Single Match
                </Button>
                <Button variant="ghost" onClick={() => onDelete(h.id)}>
                  Delete
                </Button>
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
    <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} />
          <span className="truncate text-sm font-medium text-slate-700">{name}</span>
        </div>
        <div className="ml-4 font-mono text-xs text-slate-500">{score}</div>
      </div>
      <NRRValue value={nrr} formatted={formatNRR(nrr)} className="text-base" />
    </div>
  );
}
