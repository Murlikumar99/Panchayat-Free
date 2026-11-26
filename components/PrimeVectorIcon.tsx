'use client';

import React from 'react';
import { SVG_ICON_CATALOG, type SvgIconAsset } from '@/lib/svg-icons';

interface PrimeVectorIconProps {
  icon?: SvgIconAsset;
  iconId?: string;
  size?: number;
  className?: string;
  color?: string;
  preserveBrandColors?: boolean;
}

export function getSvgIconById(id: string): SvgIconAsset | undefined {
  return SVG_ICON_CATALOG.find((item) => item.id === id);
}

export function PrimeVectorIcon({
  icon,
  iconId,
  size = 24,
  className = '',
  color,
  preserveBrandColors = true,
}: PrimeVectorIconProps) {
  const resolved = icon ?? (iconId ? getSvgIconById(iconId) : undefined);

  if (!resolved) {
    return null;
  }

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={resolved.viewBox}
      fill="none"
      role="img"
      aria-label={resolved.title}
      className={className}
      style={color ? { color } : undefined}
    >
      <title>{resolved.title}</title>
      {resolved.shapes.map((shape, index) => {
        const resolvePaint = (paint?: string) => {
          if (!paint) return undefined;
          if (!preserveBrandColors && paint !== 'none') {
            return 'currentColor';
          }
          return paint;
        };

        if (shape.type === 'rect') {
          return (
            <rect
              key={index}
              x={shape.x}
              y={shape.y}
              width={shape.width}
              height={shape.height}
              rx={shape.rx}
              ry={shape.ry}
              fill={resolvePaint(shape.fill)}
              stroke={resolvePaint(shape.stroke)}
              strokeWidth={shape.strokeWidth}
            />
          );
        }

        if (shape.type === 'circle') {
          return (
            <circle
              key={index}
              cx={shape.cx}
              cy={shape.cy}
              r={shape.r}
              fill={resolvePaint(shape.fill)}
              stroke={resolvePaint(shape.stroke)}
              strokeWidth={shape.strokeWidth}
            />
          );
        }

        if (shape.type === 'line') {
          return (
            <line
              key={index}
              x1={shape.x1}
              y1={shape.y1}
              x2={shape.x2}
              y2={shape.y2}
              stroke={resolvePaint(shape.stroke)}
              strokeWidth={shape.strokeWidth}
              strokeLinecap={shape.strokeLinecap}
            />
          );
        }

        if (shape.type === 'polyline') {
          return (
            <polyline
              key={index}
              points={shape.points}
              fill={resolvePaint(shape.fill)}
              stroke={resolvePaint(shape.stroke)}
              strokeWidth={shape.strokeWidth}
              strokeLinecap={shape.strokeLinecap}
              strokeLinejoin={shape.strokeLinejoin}
            />
          );
        }

        return (
          <path
            key={index}
            d={shape.d}
            fill={resolvePaint(shape.fill)}
            fillRule={shape.fillRule}
            clipRule={shape.clipRule}
            stroke={resolvePaint(shape.stroke)}
            strokeWidth={shape.strokeWidth}
            strokeLinecap={shape.strokeLinecap}
            strokeLinejoin={shape.strokeLinejoin}
          />
        );
      })}
    </svg>
  );
}
