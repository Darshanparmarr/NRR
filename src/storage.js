// Lightweight localStorage persistence with an 8-hour expiry window.
// All data is local to the browser; nothing leaves the device.

export const EXPIRY_MS = 8 * 60 * 60 * 1000; // 8 hours
const PREFIX = 'cricket-nrr:';

/**
 * Load a value saved with saveState. Returns `fallback` if missing, corrupt,
 * or older than the 8-hour window (sliding from the last save).
 */
export function loadState(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return fallback;
    const { savedAt, data } = JSON.parse(raw);
    if (!savedAt || Date.now() - savedAt > EXPIRY_MS) {
      localStorage.removeItem(PREFIX + key);
      return fallback;
    }
    return data;
  } catch {
    return fallback;
  }
}

/** Persist a value, stamping it with the current time. */
export function saveState(key, data) {
  try {
    localStorage.setItem(
      PREFIX + key,
      JSON.stringify({ savedAt: Date.now(), data })
    );
  } catch {
    /* storage full / unavailable — fail silently */
  }
}

/**
 * Load the history log, dropping any entries older than 8 hours
 * (per-entry expiry, based on each entry's own timestamp).
 */
export function loadHistory() {
  try {
    const raw = localStorage.getItem(PREFIX + 'history');
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    const cutoff = Date.now() - EXPIRY_MS;
    return arr.filter((e) => e && e.timestamp >= cutoff);
  } catch {
    return [];
  }
}

/** Persist the history log (already-pruned array). */
export function saveHistory(entries) {
  try {
    localStorage.setItem(PREFIX + 'history', JSON.stringify(entries));
  } catch {
    /* ignore */
  }
}
