// Small reusable presentational primitives shared across both modes.
import React from 'react';

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-pitch-100 bg-white shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionTitle({ children, sub }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold text-pitch-800">{children}</h2>
      {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
    </div>
  );
}

/** Labelled input with inline error message. */
export function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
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
      className={`${baseInput} font-mono ${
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
      'bg-pitch-600 text-white hover:bg-pitch-700 focus:ring-pitch-300',
    secondary:
      'bg-white text-pitch-700 border border-pitch-300 hover:bg-pitch-50 focus:ring-pitch-200',
    ghost: 'bg-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-100',
    danger: 'bg-white text-red-600 border border-red-200 hover:bg-red-50 focus:ring-red-200',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium outline-none transition focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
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

/** Coloured NRR value: green for positive, red for negative, slate for 0/—. */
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
    <span className={`font-mono font-semibold tabular-nums ${color} ${className}`}>
      {formatted}
    </span>
  );
}
