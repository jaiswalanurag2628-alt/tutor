/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion } from 'motion/react';

interface TapHandPointerProps {
  tapping?: boolean;
  editing?: boolean;
  className?: string;
}

/**
 * Animated human pointing/tapping hand SVG anchored right at the index fingertip.
 * Place its parent container at the exact (x%, y%) target coordinate.
 */
export default function TapHandPointer({
  tapping = true,
  editing = false,
  className = '',
}: TapHandPointerProps) {
  return (
    <div
      className={`relative pointer-events-none select-none ${className}`}
      style={{ width: 0, height: 0 }}
    >
      {/* Subtle tiny contact pulse right under the fingertip (0,0) */}
      {tapping && !editing && (
        <motion.span
          className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 border-white/90 bg-white/25 shadow-sm block"
          initial={{ scale: 0.35, opacity: 0.95 }}
          animate={{ scale: 1.55, opacity: 0 }}
          transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
        />
      )}

      {/* Exact fingertip anchor dot while positioning */}
      {editing && (
        <span className="absolute left-0 top-0 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-stone-950 shadow-md z-10 block" />
      )}

      {/* Pointing human hand SVG: fingertip is positioned at (22, 6) inside viewBox 0 0 64 76 */}
      <motion.div
        className="absolute"
        style={{
          left: '-20px',
          top: '-4px',
          transformOrigin: '20px 6px',
        }}
        animate={
          editing
            ? { y: 0, rotate: 0, scale: 1 }
            : tapping
              ? { y: [0, 7, 0], x: [0, 2, 0], scale: [1, 0.93, 1] }
              : { y: [0, 4, 0] }
        }
        transition={{
          duration: tapping ? 1.1 : 1.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <svg
          width="58"
          height="68"
          viewBox="0 0 64 76"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          style={{ filter: 'drop-shadow(0 6px 10px rgba(0, 0, 0, 0.45))' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="handSkinGrad" x1="16" y1="6" x2="50" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FBD7B8" />
              <stop offset="55%" stopColor="#F0BC94" />
              <stop offset="100%" stopColor="#DEA075" />
            </linearGradient>
            <linearGradient id="handCuffGrad" x1="22" y1="58" x2="52" y2="74" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
          </defs>

          {/* Hand silhouette: pointing index finger (tip at x=22, y=6) + curled fingers + thumb */}
          <path
            d="M22 6C24.8 6 27 8.2 27 11V28.5C28.4 27.6 30 27.4 31.6 27.9C33.4 28.4 34.7 29.8 35.1 31.4C36.6 30.6 38.4 30.5 40 31.2C41.8 32 42.9 33.6 43.1 35.3C44.5 34.7 46.2 34.8 47.6 35.7C49.3 36.8 50.2 38.7 50.1 40.9L49.4 51.8C49 56.5 45.6 60.4 41.2 61.6L38.2 62.4C31.7 64.1 24.8 61.4 21.1 55.8L12.7 43C11.1 40.6 11.7 37.3 14 35.7C16.2 34.2 19.2 34.6 20.9 36.7L22 38V11C22 8.2 19.2 6 22 6Z"
            fill="url(#handSkinGrad)"
            stroke="#8C583A"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Fingernail highlight on index finger */}
          <path
            d="M19.6 12.2C19.6 9.8 20.7 8.4 22 8.4C23.3 8.4 24.4 9.8 24.4 12.2C24.4 13.4 23.4 14 22 14C20.6 14 19.6 13.4 19.6 12.2Z"
            fill="#FFEFE2"
            opacity="0.88"
          />

          {/* Subtle index knuckle creases */}
          <path d="M19.5 22.5H24.5" stroke="#C58860" strokeWidth="1.2" strokeLinecap="round" opacity="0.65" />
          <path d="M19.8 29.5H24.2" stroke="#C58860" strokeWidth="1.2" strokeLinecap="round" opacity="0.55" />

          {/* Curled middle / ring / pinky separators */}
          <path d="M27.2 29.5V39" stroke="#B67953" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M35 31.8V41" stroke="#B67953" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M43 35.6V43.5" stroke="#B67953" strokeWidth="1.6" strokeLinecap="round" />

          {/* Palm crease */}
          <path
            d="M25.5 47.5C31 44.5 38 45.2 42.5 49.5"
            stroke="#C58860"
            strokeWidth="1.3"
            strokeLinecap="round"
            opacity="0.55"
          />

          {/* Subtle wrist cuff for polished look */}
          <rect
            x="21.5"
            y="60"
            width="24"
            height="10"
            rx="4"
            transform="rotate(-12 21.5 60)"
            fill="url(#handCuffGrad)"
            stroke="#1E3A8A"
            strokeWidth="1.5"
          />
          <rect
            x="23.5"
            y="58.5"
            width="20"
            height="3"
            rx="1.5"
            transform="rotate(-12 23.5 58.5)"
            fill="#FFFFFF"
            opacity="0.85"
          />
        </svg>
      </motion.div>
    </div>
  );
}
