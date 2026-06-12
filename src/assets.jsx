// Hand-drawn decorative cricket SVG artwork. Purely presentational
// (aria-hidden); size and animate via className from the caller.
import React, { useId } from 'react';

/** Shiny red leather cricket ball with stitched seam. */
export function BallIcon({ className = 'h-8 w-8' }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-g`} cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#ef7a64" />
          <stop offset="55%" stopColor="#c93b2b" />
          <stop offset="100%" stopColor="#7e1d11" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="29" fill={`url(#${id}-g)`} />
      <path d="M22 5.5 C12.5 21 12.5 43 22 58.5" fill="none" stroke="#f7e7d3" strokeWidth="2.2" />
      <path d="M42 5.5 C51.5 21 51.5 43 42 58.5" fill="none" stroke="#f7e7d3" strokeWidth="2.2" />
      <path d="M26 7 C17.5 21.5 17.5 42.5 26 57" fill="none" stroke="#f7e7d3" strokeWidth="1.4" strokeDasharray="1.5 3.5" />
      <path d="M38 7 C46.5 21.5 46.5 42.5 38 57" fill="none" stroke="#f7e7d3" strokeWidth="1.4" strokeDasharray="1.5 3.5" />
      <ellipse cx="24" cy="20" rx="7" ry="10" fill="#ffffff" opacity=".14" />
    </svg>
  );
}

/** Willow cricket bat, slightly angled. */
export function BatIcon({ className = 'h-6 w-6' }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g transform="rotate(24 32 32)">
        <rect x="29" y="4" width="6" height="16" rx="3" fill="#6b3f1d" />
        <path d="M29 8 h6 M29 12 h6 M29 16 h6" stroke="#9c6632" strokeWidth="1.2" />
        <rect x="24" y="18" width="16" height="42" rx="7" fill="#ecd09a" stroke="#c9a25f" strokeWidth="1.5" />
        <path d="M32 23 v32" stroke="#d9b87c" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

/**
 * Three stumps with bails. Pass broken={true} and the bails fly off and the
 * middle stump tilts (animated via .stumps-broken CSS in index.css).
 */
export function StumpsIcon({ className = 'h-8 w-8', broken = false }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <g className={broken ? 'stumps-broken' : ''} stroke="#a87f3f" strokeWidth=".9">
        <rect x="18" y="22" width="6" height="36" rx="3" fill="#e6bd80" />
        <rect className="stump-mid" x="29" y="22" width="6" height="36" rx="3" fill="#e6bd80" />
        <rect x="40" y="22" width="6" height="36" rx="3" fill="#e6bd80" />
        <rect className="bail-left" x="19" y="16" width="13" height="4.5" rx="2.2" fill="#d9a85f" />
        <rect className="bail-right" x="32" y="16" width="13" height="4.5" rx="2.2" fill="#d9a85f" />
      </g>
      <path d="M10 60 h44" stroke="#268a44" strokeWidth="2" strokeLinecap="round" opacity=".35" />
    </svg>
  );
}

/** Golden championship trophy. */
export function TrophyIcon({ className = 'h-6 w-6' }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-au`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path
        d="M18 8 h28 v12 c0 10 -6.3 17 -14 17 s-14 -7 -14 -17 z"
        fill={`url(#${id}-au)`}
        stroke="#d97706"
        strokeWidth="1.5"
      />
      <path
        d="M18 12 h-7 c0 9 3 14 10 15 M46 12 h7 c0 9 -3 14 -10 15"
        fill="none"
        stroke="#d97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect x="29" y="36" width="6" height="8" fill="#d97706" />
      <rect x="22" y="44" width="20" height="6" rx="2" fill={`url(#${id}-au)`} stroke="#d97706" strokeWidth="1.2" />
      <rect x="19" y="50" width="26" height="6" rx="2" fill="#b45309" />
      <ellipse cx="26" cy="16" rx="3" ry="5" fill="#fff" opacity=".35" />
    </svg>
  );
}

/** Simple line clock (for the History tab). */
export function ClockIcon({ className = 'h-5 w-5' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  );
}

/**
 * Wide decorative night-stadium scene: tiered stands, floodlights with a warm
 * glow, mowed outfield rings and a pitch. Place absolutely behind hero text,
 * e.g. className="absolute inset-x-0 bottom-0 h-full w-full opacity-30".
 */
export function StadiumHero({ className = '' }) {
  const id = useId();
  return (
    <svg
      viewBox="0 0 1200 300"
      preserveAspectRatio="xMidYMax slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#fff6cf" stopOpacity=".85" />
          <stop offset="100%" stopColor="#fff6cf" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* tiered stands */}
      <ellipse cx="600" cy="320" rx="640" ry="190" fill="none" stroke="#ffffff" strokeOpacity=".09" strokeWidth="26" />
      <ellipse cx="600" cy="320" rx="530" ry="152" fill="none" stroke="#ffffff" strokeOpacity=".07" strokeWidth="20" />
      <ellipse cx="600" cy="320" rx="430" ry="118" fill="none" stroke="#ffffff" strokeOpacity=".06" strokeWidth="16" />

      {/* outfield with mowed rings */}
      <ellipse cx="600" cy="322" rx="360" ry="92" fill="#2f7d4b" opacity=".5" />
      <ellipse cx="600" cy="322" rx="290" ry="72" fill="none" stroke="#1d5c34" strokeOpacity=".5" strokeWidth="14" />
      <ellipse cx="600" cy="322" rx="210" ry="52" fill="none" stroke="#1d5c34" strokeOpacity=".4" strokeWidth="14" />

      {/* pitch with creases */}
      <rect x="566" y="276" width="68" height="52" rx="5" fill="#d9bf86" opacity=".9" />
      <path d="M574 286 h52 M574 318 h52" stroke="#fffbe9" strokeWidth="2" opacity=".8" />
      <path d="M581 282 v8 M619 282 v8 M581 314 v8 M619 314 v8" stroke="#fffbe9" strokeWidth="1.4" opacity=".7" />

      {/* left floodlight */}
      <g>
        <circle cx="150" cy="68" r="64" fill={`url(#${id}-glow)`} />
        <rect x="146" y="74" width="7" height="170" rx="3" fill="#c7d4cb" opacity=".55" />
        <rect x="116" y="40" width="68" height="34" rx="8" fill="#10261b" stroke="#c7d4cb" strokeOpacity=".5" strokeWidth="2" />
        <g fill="#ffec9e">
          <circle cx="132" cy="51" r="4" />
          <circle cx="150" cy="51" r="4" />
          <circle cx="168" cy="51" r="4" />
          <circle cx="132" cy="64" r="4" />
          <circle cx="150" cy="64" r="4" />
          <circle cx="168" cy="64" r="4" />
        </g>
      </g>

      {/* right floodlight */}
      <g>
        <circle cx="1050" cy="68" r="64" fill={`url(#${id}-glow)`} />
        <rect x="1046" y="74" width="7" height="170" rx="3" fill="#c7d4cb" opacity=".55" />
        <rect x="1016" y="40" width="68" height="34" rx="8" fill="#10261b" stroke="#c7d4cb" strokeOpacity=".5" strokeWidth="2" />
        <g fill="#ffec9e">
          <circle cx="1032" cy="51" r="4" />
          <circle cx="1050" cy="51" r="4" />
          <circle cx="1068" cy="51" r="4" />
          <circle cx="1032" cy="64" r="4" />
          <circle cx="1050" cy="64" r="4" />
          <circle cx="1068" cy="64" r="4" />
        </g>
      </g>
    </svg>
  );
}

/** Empty-state illustration: stumps, a resting ball and grass tufts. */
export function EmptyNets({ className = 'h-28 w-auto' }) {
  return (
    <svg viewBox="0 0 220 130" className={className} aria-hidden="true">
      <ellipse cx="110" cy="112" rx="86" ry="12" fill="#268a44" opacity=".12" />
      <g stroke="#a87f3f" strokeWidth=".8">
        <rect x="86" y="38" width="7" height="68" rx="3.5" fill="#e6bd80" />
        <rect x="103" y="38" width="7" height="68" rx="3.5" fill="#e6bd80" />
        <rect x="120" y="38" width="7" height="68" rx="3.5" fill="#e6bd80" />
        <rect x="87" y="31" width="17" height="5" rx="2.5" fill="#d9a85f" />
        <rect x="105" y="31" width="17" height="5" rx="2.5" fill="#d9a85f" />
      </g>
      <circle cx="168" cy="100" r="13" fill="#c93b2b" />
      <path
        d="M161 89 C158 96 158 104 161 111 M175 89 C178 96 178 104 175 111"
        stroke="#f7e7d3"
        strokeWidth="1.4"
        fill="none"
      />
      <ellipse cx="164" cy="95" rx="3.5" ry="5" fill="#fff" opacity=".18" />
      <path
        d="M40 108 q2 -8 4 0 M48 110 q2 -7 4 0 M186 106 q2 -8 4 0 M196 110 q2 -7 4 0"
        stroke="#268a44"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
        opacity=".5"
      />
    </svg>
  );
}
