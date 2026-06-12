// Reusable presentational primitives shared across all screens.
import React from 'react';

/** Team accent palettes — Team A is pitch green, Team B is sky blue. */
export const ACCENTS = {
  a: {
    band: 'bg-gradient-to-r from-pitch-700 via-pitch-600 to-pitch-500',
    dot: 'bg-pitch-500',
    chip: 'bg-pitch-100 text-pitch-800',
    rail: 'from-pitch-600 to-pitch-400',
  },
  b: {
    band: 'bg-gradient-to-r from-sky-700 via-sky-600 to-sky-500',
    dot: 'bg-sky-500',
    chip: 'bg-sky-100 text-sky-800',
    rail: 'from-sky-600 to-sky-400',
  },
};

export function Card({ children, className = '' }) {
  return (
    <div
      className={`animate-rise-in rounded-2xl border border-pitch-100/80 bg-white shadow-card ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold tracking-tight text-pitch-800">{children}</h2>
      {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
    </div>
  );
}

/** Labelled input with inline error message. */
export function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </span>
      {children}
      {hint && !error && <span className="text-xs text-slate-400">{hint}</span>}
      {error && <span className="text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}

const baseInput =
  'w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition ' +
  'focus:border-pitch-500 focus:ring-2 focus:ring-pitch-200';

export function TextInput({ error, className = '', ...props }) {
  return (
    <input
      {...props}
      className={`${baseInput} ${
        error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300'
      } ${className}`}
    />
  );
}

export function NumberInput({ error, className = '', ...props }) {
  return (
    <input
      type="number"
      inputMode="numeric"
      {...props}
      className={`${baseInput} font-score font-semibold ${
        error ? 'border-red-400 focus:ring-red-200' : 'border-slate-300'
      } ${className}`}
    />
  );
}

export function Select({ error, className = '', children, ...props }) {
  return (
    <select
      {...props}
      className={`${baseInput} ${
        error ? 'border-red-400' : 'border-slate-300'
      } ${className}`}
    >
      {children}
    </select>
  );
}

export function Button({ variant = 'primary', className = '', ...props }) {
  const variants = {
    primary:
      'bg-gradient-to-b from-pitch-500 to-pitch-600 text-white shadow-sm hover:from-pitch-600 hover:to-pitch-700 hover:shadow-glow focus:ring-pitch-300',
    secondary:
      'bg-white text-pitch-700 border border-pitch-300 hover:bg-pitch-50 focus:ring-pitch-200',
    ghost: 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100',
    danger:
      'bg-white text-red-600 border border-red-200 hover:bg-red-50 focus:ring-red-200',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold outline-none transition active:scale-[.98] focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${variants[variant]} ${className}`}
    />
  );
}

export function Checkbox({ label, checked, onChange, disabled }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        className="h-4 w-4 rounded border-slate-300 text-pitch-600 focus:ring-pitch-300 disabled:opacity-50"
      />
      <span className={disabled ? 'text-slate-400' : ''}>{label}</span>
    </label>
  );
}

/** Coloured NRR value: green positive, red negative, slate for 0 / invalid. */
export function NRRValue({ value, formatted, className = '' }) {
  const color =
    value === null || value === undefined || !Number.isFinite(value)
      ? 'text-slate-400'
      : value > 0
      ? 'text-pitch-600'
      : value < 0
      ? 'text-red-600'
      : 'text-slate-600';
  return (
    <span className={`font-score font-bold tabular-nums ${color} ${className}`}>
      {formatted}
    </span>
  );
}

/** Round team avatar with initials; colour derived from the team name. */
export function TeamBadge({ name = '?', className = 'h-8 w-8 text-xs' }) {
  const initials =
    String(name)
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase() || '?';
  let h = 7;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) % 360;
  return (
    <span
      className={`inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold text-white shadow-sm ${className}`}
      style={{
        background: `linear-gradient(135deg, hsl(${h},58%,46%), hsl(${(h + 40) % 360},58%,36%))`,
      }}
    >
      {initials}
    </span>
  );
}

const CONFETTI_COLORS = ['#f59e0b', '#36a857', '#c93b2b', '#0ea5e9', '#fcd34d', '#ffffff'];

/**
 * Celebration burst. Parent must be `relative`. Re-triggers whenever the
 * numeric `burst` key increments (0 renders nothing).
 */
export function ConfettiBurst({ burst = 0, count = 22 }) {
  if (!burst) return null;
  return (
    <div
      key={burst}
      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-0 overflow-visible"
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="absolute top-0 animate-confetti-fall rounded-[2px]"
          style={{
            left: `${(i * 100) / count + (Math.random() * 4 - 2)}%`,
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${Math.random() * 0.25}s`,
            transform: `rotate(${Math.random() * 360}deg)`,
            width: i % 3 ? 6 : 8,
            height: i % 2 ? 10 : 7,
          }}
        />
      ))}
    </div>
  );
}
