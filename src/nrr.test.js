import { describe, it, expect } from 'vitest';
import {
  parseOvers,
  oversToDecimal,
  decimalToOvers,
  effectiveOvers,
  matchNRR,
  tournamentNRR,
  formatNRR,
  validateInnings,
  OversError,
  DEFAULT_POINTS,
} from './nrr.js';

describe('oversToDecimal — O.B notation conversion', () => {
  it('converts 47.3 overs to 47.5 decimal (balls/6, NOT decimal 47.3)', () => {
    expect(oversToDecimal('47.3')).toBeCloseTo(47.5, 10);
    // The classic trap: it must NOT equal the literal 47.3.
    expect(oversToDecimal('47.3')).not.toBeCloseTo(47.3, 5);
  });

  it('handles each ball value', () => {
    expect(oversToDecimal('10.0')).toBeCloseTo(10.0, 10);
    expect(oversToDecimal('10.1')).toBeCloseTo(10 + 1 / 6, 10);
    expect(oversToDecimal('10.5')).toBeCloseTo(10 + 5 / 6, 10);
  });

  it('accepts a plain integer (no balls)', () => {
    expect(oversToDecimal('50')).toBe(50);
    expect(oversToDecimal(20)).toBe(20);
  });

  it('rejects a balls digit > 5', () => {
    expect(() => oversToDecimal('47.7')).toThrow(OversError);
    expect(() => oversToDecimal('47.6')).toThrow(/0–5/);
  });

  it('rejects malformed input (two ball digits, letters, negatives)', () => {
    expect(() => oversToDecimal('47.30')).toThrow(OversError);
    expect(() => oversToDecimal('-5')).toThrow(OversError);
    expect(() => oversToDecimal('abc')).toThrow(OversError);
    expect(() => oversToDecimal('')).toThrow(/required/);
  });
});

describe('parseOvers', () => {
  it('splits whole overs and balls', () => {
    expect(parseOvers('47.3')).toEqual({ overs: 47, balls: 3 });
    expect(parseOvers('50')).toEqual({ overs: 50, balls: 0 });
  });
});

describe('decimalToOvers — round trip back to O.B', () => {
  it('47.5 decimal => "47.3"', () => {
    expect(decimalToOvers(47.5)).toBe('47.3');
  });
  it('round trips', () => {
    expect(decimalToOvers(oversToDecimal('19.4'))).toBe('19.4');
  });
});

describe('effectiveOvers — all-out full-quota rule', () => {
  it('uses FULL allotted overs when all out (35.4 of 50 => 50)', () => {
    expect(effectiveOvers('35.4', 50, true)).toBe(50);
  });

  it('uses actual overs when NOT all out (won with balls to spare)', () => {
    expect(effectiveOvers('47.3', 50, false)).toBeCloseTo(47.5, 10);
  });

  it('all out on the very last ball still uses allotted', () => {
    // All out 49.5 of 50 → still 50 by the rule (consistent).
    expect(effectiveOvers('49.5', 50, true)).toBe(50);
  });

  it('uses revised allotted overs for the all-out rule (rain)', () => {
    // Bowled out in 28.2 of a match reduced to 40 overs → use 40.
    expect(effectiveOvers('28.2', 40, true)).toBe(40);
  });
});

describe('matchNRR — single match', () => {
  it("one team's NRR is the negative of the other's", () => {
    const r = matchNRR(
      { runs: 200, overs: '50', allotted: 50, allOut: false },
      { runs: 150, overs: '50', allotted: 50, allOut: false }
    );
    expect(r.teamA.nrr).toBeCloseTo(200 / 50 - 150 / 50, 10); // +1.0
    expect(r.teamB.nrr).toBeCloseTo(-r.teamA.nrr, 10);
  });

  it('applies the all-out full-quota substitution for the bowled-out side', () => {
    // Team B all out for 120 in 35.4 of 50 → overs used = 50.
    const r = matchNRR(
      { runs: 121, overs: '40.2', allotted: 50, allOut: false },
      { runs: 120, overs: '35.4', allotted: 50, allOut: true }
    );
    const oa = 40 + 2 / 6;
    const expectedA = 121 / oa - 120 / 50;
    expect(r.teamA.nrr).toBeCloseTo(expectedA, 10);
    expect(r.teamB.decimalOvers).toBe(50);
    expect(r.teamB.allOutApplied).toBe(true);
  });

  it('never yields NaN/Infinity for 0 overs', () => {
    const r = matchNRR(
      { runs: 0, overs: '0', allotted: 50, allOut: false },
      { runs: 0, overs: '0', allotted: 50, allOut: false }
    );
    expect(r.teamA.nrr).toBeNull();
  });
});

describe('tournamentNRR — AGGREGATE not average', () => {
  const teams = [
    { id: 't1', name: 'Alpha' },
    { id: 't2', name: 'Beta' },
    { id: 't3', name: 'Gamma' },
  ];

  it('aggregates Σruns/Σovers — NOT the mean of per-match NRRs', () => {
    // Alpha plays two matches with very different overs totals so that
    // aggregate and average-of-NRRs DIVERGE — proving the trap is avoided.
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 100, overs: '10', allotted: 50, allOut: false },
        inningsB: { runs: 50, overs: '10', allotted: 50, allOut: false },
        status: 'Completed',
        result: 't1',
      },
      {
        id: 'm2',
        teamA: 't1',
        teamB: 't3',
        inningsA: { runs: 300, overs: '50', allotted: 50, allOut: false },
        inningsB: { runs: 250, overs: '50', allotted: 50, allOut: false },
        status: 'Completed',
        result: 't1',
      },
    ];

    const standings = tournamentNRR(teams, matches);
    const alpha = standings.find((s) => s.teamId === 't1');

    // Aggregate: (100+300)/(10+50) − (50+250)/(10+50) = 400/60 − 300/60 ≈ 1.667
    const aggregate = 400 / 60 - 300 / 60;
    expect(alpha.nrr).toBeCloseTo(aggregate, 10);

    // Average-of-per-match-NRRs would be a very different 3.0:
    const m1nrr = 100 / 10 - 50 / 10; // +5.0
    const m2nrr = 300 / 50 - 250 / 50; // +1.0
    const averageTrap = (m1nrr + m2nrr) / 2; // +3.0
    // Prove they differ sharply, so we're definitely NOT averaging.
    expect(averageTrap).toBeCloseTo(3.0, 10);
    expect(alpha.nrr).not.toBeCloseTo(averageTrap, 5);
  });

  it('awards points: win=2, loss=0, tie=1 each', () => {
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 160, overs: '20', allotted: 20, allOut: false },
        inningsB: { runs: 150, overs: '20', allotted: 20, allOut: false },
        status: 'Completed',
        result: 't1',
      },
    ];
    const s = tournamentNRR(teams, matches);
    expect(s.find((x) => x.teamId === 't1').points).toBe(2);
    expect(s.find((x) => x.teamId === 't2').points).toBe(0);
    expect(s.find((x) => x.teamId === 't1').won).toBe(1);
    expect(s.find((x) => x.teamId === 't2').lost).toBe(1);
  });

  it('ties still count runs/overs in NRR and award 1 point each', () => {
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 150, overs: '20', allotted: 20, allOut: false },
        inningsB: { runs: 150, overs: '20', allotted: 20, allOut: false },
        status: 'Completed',
        result: 'Tie',
      },
    ];
    const s = tournamentNRR(teams, matches);
    const t1 = s.find((x) => x.teamId === 't1');
    expect(t1.tied).toBe(1);
    expect(t1.points).toBe(1);
    expect(t1.oversFor).toBe(20); // overs were counted
    expect(t1.nrr).toBeCloseTo(0, 10);
  });

  it('EXCLUDES No Result / Abandoned from NRR but counts played + points', () => {
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 200, overs: '50', allotted: 50, allOut: false },
        inningsB: { runs: 100, overs: '50', allotted: 50, allOut: false },
        status: 'No Result',
        result: null,
      },
    ];
    const s = tournamentNRR(teams, matches);
    const t1 = s.find((x) => x.teamId === 't1');
    expect(t1.played).toBe(1);
    expect(t1.noResult).toBe(1);
    expect(t1.points).toBe(1);
    expect(t1.runsFor).toBe(0); // nothing accumulated for NRR
    expect(t1.oversFor).toBe(0);
    expect(t1.nrr).toBeNull(); // no completed matches → no NRR
  });

  it('all-out full quota flows through tournament aggregation', () => {
    // Beta all out 120 in 30.0 of 50 vs Alpha 121/2 in 35.2.
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 121, overs: '35.2', allotted: 50, allOut: false },
        inningsB: { runs: 120, overs: '30.0', allotted: 50, allOut: true },
        status: 'Completed',
        result: 't1',
      },
    ];
    const s = tournamentNRR(teams, matches);
    const beta = s.find((x) => x.teamId === 't2');
    expect(beta.oversFor).toBe(50); // all-out → full quota
  });

  it('sorts by points desc, then NRR desc', () => {
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 200, overs: '50', allotted: 50, allOut: false },
        inningsB: { runs: 100, overs: '50', allotted: 50, allOut: false },
        status: 'Completed',
        result: 't1',
      },
      {
        id: 'm2',
        teamA: 't3',
        teamB: 't2',
        inningsA: { runs: 110, overs: '50', allotted: 50, allOut: false },
        inningsB: { runs: 100, overs: '50', allotted: 50, allOut: false },
        status: 'Completed',
        result: 't3',
      },
    ];
    const s = tournamentNRR(teams, matches);
    // t1 and t3 both have 2 pts; t1 has higher NRR → t1 first.
    expect(s[0].teamId).toBe('t1');
    expect(s[1].teamId).toBe('t3');
    expect(s[2].teamId).toBe('t2');
  });

  it('honours configurable points', () => {
    const matches = [
      {
        id: 'm1',
        teamA: 't1',
        teamB: 't2',
        inningsA: { runs: 160, overs: '20', allotted: 20, allOut: false },
        inningsB: { runs: 150, overs: '20', allotted: 20, allOut: false },
        status: 'Completed',
        result: 't1',
      },
    ];
    const s = tournamentNRR(teams, matches, { win: 3, loss: 0 });
    expect(s.find((x) => x.teamId === 't1').points).toBe(3);
  });
});

describe('reduced-overs (DLS) match', () => {
  it('uses revised allotted overs as the quota', () => {
    // Rain-reduced to 40 overs. Team batting first 250 in 40.
    // Team batting second all out 200 in 31.3 → overs used = 40 (revised).
    const r = matchNRR(
      { runs: 250, overs: '40', allotted: 40, allOut: false },
      { runs: 200, overs: '31.3', allotted: 40, allOut: true }
    );
    expect(r.teamB.decimalOvers).toBe(40);
    const expectedA = 250 / 40 - 200 / 40;
    expect(r.teamA.nrr).toBeCloseTo(expectedA, 10);
  });
});

describe('formatNRR', () => {
  it('3 decimals with explicit + for positive', () => {
    expect(formatNRR(1.2345)).toBe('+1.235'); // rounds half up at 3 dp
    expect(formatNRR(1.2344)).toBe('+1.234');
    expect(formatNRR(0.5)).toBe('+0.500');
  });
  it('keeps the minus sign for negative', () => {
    expect(formatNRR(-0.5)).toBe('-0.500');
  });
  it('renders exact zero without a sign and never "-0.000"', () => {
    expect(formatNRR(0)).toBe('0.000');
    expect(formatNRR(-0.0001)).toBe('0.000');
  });
  it('renders null/Infinity/NaN as a dash, never NaN/Infinity', () => {
    expect(formatNRR(null)).toBe('–');
    expect(formatNRR(Infinity)).toBe('–');
    expect(formatNRR(NaN)).toBe('–');
  });
});

describe('validateInnings', () => {
  const ok = { runs: 150, overs: '20', allotted: 20, allOut: false, wickets: 5 };

  it('passes a valid innings', () => {
    expect(validateInnings(ok)).toEqual([]);
  });
  it('rejects negative runs', () => {
    const e = validateInnings({ ...ok, runs: -1 });
    expect(e.some((x) => x.field === 'runs')).toBe(true);
  });
  it('rejects balls digit > 5 in overs', () => {
    const e = validateInnings({ ...ok, overs: '19.7' });
    expect(e.some((x) => x.field === 'overs')).toBe(true);
  });
  it('rejects overs faced > allotted', () => {
    const e = validateInnings({ ...ok, overs: '21', allotted: 20 });
    expect(e.some((x) => x.field === 'overs')).toBe(true);
  });
  it('rejects 0 overs faced with runs scored (not all out)', () => {
    const e = validateInnings({ ...ok, overs: '0', allOut: false });
    expect(e.some((x) => x.field === 'overs')).toBe(true);
  });
  it('rejects wickets > 10', () => {
    const e = validateInnings({ ...ok, wickets: 11 });
    expect(e.some((x) => x.field === 'wickets')).toBe(true);
  });
});

describe('DEFAULT_POINTS', () => {
  it('is win 2 / tie 1 / nr 1 / loss 0', () => {
    expect(DEFAULT_POINTS).toEqual({ win: 2, tie: 1, noResult: 1, loss: 0 });
  });
});
