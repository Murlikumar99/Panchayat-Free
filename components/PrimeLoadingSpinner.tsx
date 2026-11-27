'use client';

import React, { useId } from 'react';

interface PrimeLoadingSpinnerProps {
  /** Outer diameter in pixels (default: 54) */
  size?: number;
  /** Stroke thickness in viewBox units (default: 4.5) */
  strokeWidth?: number;
  /** Additional Tailwind classes */
  className?: string;
  /** Accessible label */
  label?: string;
}

/**
 * Prime Video-style circular gradient ring loading animation.
 * Features a dark translucent charcoal ring track with a smooth white gradient
 * arc tapering from a rounded pure-white leading tip into the base ring.
 */
export function PrimeLoadingSpinner({
  size = 54,
  strokeWidth = 4.5,
  className = '',
  label = 'Loading',
}: PrimeLoadingSpinnerProps) {
  const rawId = useId();
  const gradId = `prime-ring-grad-${rawId.replace(/:/g, '')}`;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      style={{ width: size, height: size }}
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
    >
      <svg
        viewBox="0 0 56 56"
        width={size}
        height={size}
        aria-hidden="true"
        className="h-full w-full animate-spin [animation-duration:0.85s]"
      >
        <defs>
          <linearGradient
            id={gradId}
            x1="5.3"
            y1="34.08"
            x2="37.93"
            y2="6.7"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.68" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
          </linearGradient>
        </defs>

        {/* Base Dark Grey Circular Ring Track */}
        <circle
          cx="28"
          cy="28"
          r="23.5"
          fill="none"
          stroke="rgba(255, 255, 255, 0.22)"
          strokeWidth={strokeWidth}
        />

        {/* Smooth White Gradient Sweep Arc with Rounded Leading Tip */}
        <path
          d="M 5.30 34.08 A 23.5 23.5 0 0 1 37.93 6.70"
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
