/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import React from 'react';

/** First letter of a display name, skipping a leading @ (user ids). */
export const avatarInitial = (name: string): string => {
  const trimmed = name.trim().replace(/^@/, '');
  const first = [...trimmed][0];
  return first ? first.toUpperCase() : '';
};

/**
 * Initials that scale with any avatar size: drawn in an SVG, so the letter
 * always takes the same share of the circle (16px member chip or 96px hero).
 */
export function AvatarInitials({ name }: { name: string }) {
  const letter = avatarInitial(name);
  if (!letter) return null;
  return (
    <svg
      viewBox="0 0 40 40"
      width="100%"
      height="100%"
      aria-hidden
      style={{ display: 'block', pointerEvents: 'none' }}
    >
      <text
        x="50%"
        y="50%"
        dy="0.36em"
        textAnchor="middle"
        fontSize="17"
        fontWeight="600"
        fill="currentColor"
        style={{ fontFamily: 'inherit' }}
      >
        {letter}
      </text>
    </svg>
  );
}
