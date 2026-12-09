/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const TabBar = style({
  flexShrink: 0,
  display: 'flex',
  height: toRem(60),
  backgroundColor: `var(--cm-rail, ${color.Background.Container})`,
  borderTop: `${config.borderWidth.B300} solid ${color.Background.ContainerLine}`,
  color: color.Background.OnContainer,
});

export const Tab = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: toRem(3),
  position: 'relative',
  opacity: 0.62,
  WebkitTapHighlightColor: 'transparent',
  transition: 'opacity 120ms ease, color 120ms ease',
  selectors: {
    '&[aria-current=page]': {
      opacity: 1,
      color: color.Primary.Main,
    },
    '&:focus-visible': {
      outline: `2px solid ${color.Primary.Main}`,
      outlineOffset: '-4px',
      borderRadius: config.radii.R400,
    },
  },
});

export const TabLabel = style({
  fontSize: toRem(11),
  fontWeight: 600,
  lineHeight: 1,
});

export const TabIcon = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  height: toRem(26),
});

export const TabDot = style({
  position: 'absolute',
  top: toRem(-2),
  right: toRem(-8),
  minWidth: toRem(16),
  height: toRem(16),
  padding: `0 ${toRem(4)}`,
  borderRadius: toRem(8),
  backgroundColor: color.Critical.Main,
  color: color.Critical.OnMain,
  fontSize: toRem(10),
  fontWeight: 700,
  display: 'grid',
  placeItems: 'center',
  boxShadow: `0 0 0 ${toRem(2)} var(--cm-rail, ${color.Background.Container})`,
});

export const TabAvatar = style({
  width: toRem(24),
  height: toRem(24),
});
