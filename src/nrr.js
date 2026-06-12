// nrr.js — Pure, fully unit-testable Cricket Net Run Rate math.
// No React, no DOM, no side effects. All overs math converts the cricket
// O.B (overs.balls) notation to decimal overs BEFORE any division.

/** Error type for invalid overs strings, so callers can distinguish it. */
export class OversError extends Error {
  constructor(message) {
    super(message);
    this.name = 'OversError';
  }
}

/**
 * Parse a cricket overs string in O.B notation into whole overs + balls.
 * Accepts a plain integer ("47") or O.B with a single ball digit ("47.3").
 * The fractional part is BALLS (0–5), NOT a decimal fraction.
 *
 * @param {string|number} oversStr e.g. "47.3", 20, "50"
 * @returns {{overs: number, balls: number}}
 * @throws {OversError} on malformed input or balls digit > 5
 */
export function parseOvers(oversStr) {
  if (oversStr === null || oversStr === undefined) {
    throw new OversError('Overs is required');
  }
  const s = String(oversStr).trim();
  if (s === '') throw new OversError('Overs is required');

  // Exactly: one-or-more digits, optionally a dot followed by ONE digit.
  // This rejects "47.30" (two digits), "-5", "4.5.6", "abc", "47." etc.
  if (!/^\d+(\.\d)?$/.test(s)) {
    throw new OversError(`Invalid overs "${s}". Overs must be a whole number (balls 0–5).`);
  }

  const [wholeStr, ballStr = '0'] = s.split('.');
  const overs = parseInt(wholeStr, 10);
  const balls = parseInt(ballStr, 10);

  if (balls > 5) {
    throw new OversError(`Balls digit must be 0–5, got ".${ballStr}" in "${s}".`);
  }
  return { overs, balls };
}

/**
 * Convert an O.B overs string to decimal overs.
 * 47.3 overs => 47 + 3/6 = 47.5 decimal overs.
 *
 * @param {string|number} oversStr
 * @returns {number} decimal overs
 * @throws {OversError}
 */
export function oversToDecimal(oversStr) {
  const { overs, balls } = parseOvers(oversStr);
  return overs + balls / 6;
}

/**
 * Convert decimal overs back to a human O.B string (for display).
 * 47.5 decimal => "47.3" (47 overs, 3 balls). Rounds to the nearest ball.
 *
 * @param {number} dec
 * @returns {string}
 */
export function decimalToOvers(dec) {
  if (dec === null || dec === undefined || Number.isNaN(dec)) return '–';
  const totalBalls = Math.round(dec * 6);
  const overs = Math.floor(totalBalls / 6);
  const balls = totalBalls % 6;
  return `${overs}.${balls}`;
}

/**
 * The all-out rule: if a side is bowled out before using its full quota,
 * the FULL allotted overs are used for NRR, regardless of balls actually
 * faced. Otherwise the actual overs faced are used.
 *
 * @param {string|number} oversFaced  actual overs faced, O.B
 * @param {string|number} allotted    allotted/quota overs (50, 20, revised…)
 * @param {boolean} isAllOut
 * @returns {number} decimal overs to use in NRR
 * @throws {OversError}
 */
export function effectiveOvers(oversFaced, allotted, isAllOut) {
  const allottedDec = oversToDecimal(allotted);
  if (isAllOut) return allottedDec;
  return oversToDecimal(oversFaced);
}

/**
 * Safe division that never returns NaN/Infinity.
 * @returns {number|null} null when overs are non-positive.
 */
export function safeRate(runs, overs) {
  if (!Number.isFinite(overs) || overs <= 0) return null;
  if (!Number.isFinite(runs)) return null;
  return runs / overs;
}

/**
 * Compute a single match's NRR for both teams.
 * NRR(team) = runsScored/oversFaced − runsConceded/oversBowled.
 * One team's NRR is exactly the negative of the other's.
 *
 * Each innings: { runs, overs, allotted, allOut }.
 * "overs bowled" by a team == the opposing innings' effective overs faced,
 * and "runs conceded" == opposing innings' runs.
 *
 * @returns {{
 *   teamA: { runs, decimalOvers, allOutApplied, forRate, againstRate, nrr },
 *   teamB: { runs, decimalOvers, allOutApplied, forRate, againstRate, nrr }
 * }}
 */
export function matchNRR(inningsA, inningsB) {
  const oa = effectiveOvers(inningsA.overs, inningsA.allotted, inningsA.allOut);
  const ob = effectiveOvers(inningsB.overs, inningsB.allotted, inningsB.allOut);

  const forA = safeRate(inningsA.runs, oa);
  const forB = safeRate(inningsB.runs, ob);

  const nrrA = forA !== null && forB !== null ? forA - forB : null;
  const nrrB = nrrA !== null ? -nrrA : null;

  return {
    teamA: {
      runs: inningsA.runs,
      decimalOvers: oa,
      allOutApplied: !!inningsA.allOut,
      forRate: forA,
      againstRate: forB,
      nrr: nrrA,
    },
    teamB: {
      runs: inningsB.runs,
      decimalOvers: ob,
      allOutApplied: !!inningsB.allOut,
      forRate: forB,
      againstRate: forA,
      nrr: nrrB,
    },
  };
}

/** Default points configuration. */
export const DEFAULT_POINTS = Object.freeze({
  win: 2,
  tie: 1,
  noResult: 1,
  loss: 0,
});

/**
 * Aggregate (NOT averaged) tournament NRR + points table.
 *
 * Tournament NRR = (Σ runsScored / Σ decimalOversFaced)
 *                − (Σ runsConceded / Σ decimalOversBowled)
 * summed across all COMPLETED matches — never the average of per-match NRRs.
 *
 * Non-completed matches (No Result / Abandoned) are EXCLUDED from NRR but
 * still count as played and award no-result points.
 *
 * @param {Array<{id:string,name:string}>} teams
 * @param {Array<object>} matches  each:
 *   { id, teamA, teamB, inningsA, inningsB, status, result }
 *   status: 'Completed' | 'No Result' | 'Abandoned'
 *   result: teamId of winner, or 'Tie', or null
 * @param {object} [pointsConfig]
 * @returns {Array<object>} standings sorted by points desc, then NRR desc.
 */
export function tournamentNRR(teams, matches, pointsConfig = DEFAULT_POINTS) {
  const pts = { ...DEFAULT_POINTS, ...pointsConfig };

  const acc = new Map();
  for (const t of teams) {
    acc.set(t.id, {
      teamId: t.id,
      name: t.name,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      noResult: 0,
      runsFor: 0,
      oversFor: 0,
      runsAgainst: 0,
      oversAgainst: 0,
      points: 0,
    });
  }

  for (const m of matches) {
    const a = acc.get(m.teamA);
    const b = acc.get(m.teamB);
    if (!a || !b) continue; // match references a removed team

    const completed = m.status === 'Completed';

    if (!completed) {
      // No Result / Abandoned: counts as played, no-result points, NO NRR.
      a.played += 1;
      b.played += 1;
      a.noResult += 1;
      b.noResult += 1;
      a.points += pts.noResult;
      b.points += pts.noResult;
      continue;
    }

    // Completed: accumulate runs/overs for NRR (Super Overs excluded by design).
    const oa = effectiveOvers(m.inningsA.overs, m.inningsA.allotted, m.inningsA.allOut);
    const ob = effectiveOvers(m.inningsB.overs, m.inningsB.allotted, m.inningsB.allOut);

    a.runsFor += Number(m.inningsA.runs);
    a.oversFor += oa;
    a.runsAgainst += Number(m.inningsB.runs);
    a.oversAgainst += ob;

    b.runsFor += Number(m.inningsB.runs);
    b.oversFor += ob;
    b.runsAgainst += Number(m.inningsA.runs);
    b.oversAgainst += oa;

    a.played += 1;
    b.played += 1;

    if (m.result === 'Tie') {
      a.tied += 1;
      b.tied += 1;
      a.points += pts.tie;
      b.points += pts.tie;
    } else if (m.result === m.teamA) {
      a.won += 1;
      b.lost += 1;
      a.points += pts.win;
      b.points += pts.loss;
    } else if (m.result === m.teamB) {
      b.won += 1;
      a.lost += 1;
      b.points += pts.win;
      a.points += pts.loss;
    }
  }

  const standings = [...acc.values()].map((s) => {
    const forRate = safeRate(s.runsFor, s.oversFor);
    const againstRate = safeRate(s.runsAgainst, s.oversAgainst);
    const nrr =
      forRate !== null && againstRate !== null ? forRate - againstRate : null;
    return { ...s, nrr };
  });

  standings.sort((x, y) => {
    if (y.points !== x.points) return y.points - x.points;
    const nx = x.nrr === null ? -Infinity : x.nrr;
    const ny = y.nrr === null ? -Infinity : y.nrr;
    if (ny !== nx) return ny - nx;
    return x.name.localeCompare(y.name);
  });

  return standings;
}

/**
 * Format an NRR number to 3 decimals with an explicit + sign for positives.
 * Never emits NaN/Infinity — null/invalid renders as "–".
 *
 * @param {number|null} n
 * @returns {string}
 */
export function formatNRR(n) {
  if (n === null || n === undefined || !Number.isFinite(n)) return '–';
  // Avoid "-0.000": clamp tiny magnitudes to 0.
  const rounded = Math.round(n * 1000) / 1000;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  if (safe > 0) return `+${safe.toFixed(3)}`;
  if (safe < 0) return safe.toFixed(3); // toFixed keeps the minus sign
  return '0.000';
}

/**
 * Validate one innings's inputs for the UI. Pure: returns an array of
 * { field, message } problems (empty array == valid).
 *
 * @param {{runs:any, overs:any, allotted:any, allOut:boolean, wickets:any}} innings
 * @returns {Array<{field:string, message:string}>}
 */
export function validateInnings(innings) {
  const errors = [];
  const { runs, overs, allotted, allOut, wickets } = innings;

  const runsNum = Number(runs);
  if (runs === '' || runs === null || runs === undefined || Number.isNaN(runsNum)) {
    errors.push({ field: 'runs', message: 'Runs is required.' });
  } else if (runsNum < 0) {
    errors.push({ field: 'runs', message: 'Runs cannot be negative.' });
  } else if (!Number.isInteger(runsNum)) {
    errors.push({ field: 'runs', message: 'Runs must be a whole number.' });
  }

  if (wickets !== undefined && wickets !== '' && wickets !== null) {
    const w = Number(wickets);
    if (Number.isNaN(w) || w < 0 || w > 10 || !Number.isInteger(w)) {
      errors.push({ field: 'wickets', message: 'Wickets must be 0–10.' });
    }
  }

  let allottedDec = null;
  try {
    allottedDec = oversToDecimal(allotted);
    if (allottedDec <= 0) {
      errors.push({ field: 'allotted', message: 'Match overs must be greater than 0.' });
    }
  } catch (e) {
    errors.push({ field: 'allotted', message: e.message });
  }

  let oversDec = null;
  try {
    oversDec = oversToDecimal(overs);
  } catch (e) {
    errors.push({ field: 'overs', message: e.message });
  }

  if (oversDec !== null) {
    if (allottedDec !== null && oversDec > allottedDec + 1e-9) {
      errors.push({
        field: 'overs',
        message: `Overs played (${oversToDecimalNice(overs)}) cannot exceed the match overs.`,
      });
    }
    // 0 overs faced but runs scored, and not all out, is impossible.
    if (oversDec <= 0 && !allOut && !Number.isNaN(runsNum) && runsNum > 0) {
      errors.push({
        field: 'overs',
        message: 'Overs played is 0 but runs were scored.',
      });
    }
  }

  return errors;
}

// Small internal helper for nicer messages (kept private-ish; still exported
// only via validateInnings usage). Not part of the public test surface.
function oversToDecimalNice(oversStr) {
  try {
    return oversToDecimal(oversStr).toFixed(3);
  } catch {
    return String(oversStr);
  }
}
