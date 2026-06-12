// Adapter between the friendly UI innings shape (separate Overs + Balls fields,
// "Match Overs") and the calc shape that nrr.js expects (O.B overs string,
// "allotted"). Keeping this here lets nrr.js stay pure and unchanged.

/** Fresh empty innings for the UI forms. */
export const blankInnings = (matchOvers = '50') => ({
  runs: '',
  oversWhole: '',
  balls: '0',
  wickets: '',
  matchOvers,
  allOut: false,
});

/** Combine the Overs + Balls fields into a cricket O.B string ("19.4"). */
export function oversString(form) {
  const wRaw = String(form.oversWhole ?? '').trim();
  if (wRaw === '') return '';
  // Only keep the integer part of whole overs (balls live in their own field).
  const w = wRaw.includes('.') ? wRaw.split('.')[0] : wRaw;
  const b = String(form.balls ?? '0').trim() || '0';
  return b === '0' ? w : `${w}.${b}`;
}

/** Map a UI innings to the shape nrr.js calc functions consume. */
export function toCalc(form) {
  return {
    runs: Number(form.runs),
    overs: oversString(form),
    allotted: String(form.matchOvers),
    allOut: !!form.allOut,
  };
}

/** Map a UI innings to the shape validateInnings consumes. */
export function toValidate(form) {
  return {
    runs: form.runs,
    overs: oversString(form),
    allotted: String(form.matchOvers),
    allOut: !!form.allOut,
    wickets: form.wickets,
  };
}

/** Migrate an old-style innings ({overs:"47.3", allotted}) to the new shape. */
export function fromLegacy(innings) {
  if (!innings) return blankInnings();
  if ('oversWhole' in innings) return innings; // already new shape
  const [w = '', b = '0'] = String(innings.overs ?? '').split('.');
  return {
    runs: innings.runs ?? '',
    oversWhole: w,
    balls: b || '0',
    wickets: innings.wickets ?? '',
    matchOvers: String(innings.allotted ?? '50'),
    allOut: !!innings.allOut,
  };
}
