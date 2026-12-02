/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const ThemeGrid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${toRem(150)}, 1fr))`,
  gap: config.space.S300,
});

export const ThemeCard = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  gap: config.space.S200,
  padding: config.space.S200,
  borderRadius: config.radii.R400,
  border: `${config.borderWidth.B400} solid transparent`,
  transition: 'border-color 120ms ease, transform 120ms ease',
  selectors: {
    '&:hover': { borderColor: color.SurfaceVariant.ContainerLine },
    '&:focus-visible': { outline: `${config.borderWidth.B600} solid ${color.Other.FocusRing}` },
    '&[aria-pressed=true]': { borderColor: color.Primary.Main },
    '&[aria-disabled=true]': { cursor: 'not-allowed', opacity: config.opacity.Disabled },
  },
});

export const Preview = style({
  display: 'flex',
  height: toRem(76),
  borderRadius: config.radii.R300,
  overflow: 'hidden',
  boxShadow: `0 0 0 ${config.borderWidth.B300} ${color.SurfaceVariant.ContainerLine}`,
});

export const PreviewRail = style({
  width: toRem(18),
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: toRem(4),
  paddingTop: toRem(6),
});

export const PreviewDot = style({
  width: toRem(10),
  height: toRem(10),
  borderRadius: '50%',
});

export const PreviewNav = style({
  width: toRem(38),
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(5),
  padding: toRem(6),
});

export const PreviewChat = style({
  flexGrow: 1,
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'flex-end',
  gap: toRem(5),
  padding: toRem(6),
});

export const PreviewLine = style({
  height: toRem(4),
  borderRadius: toRem(2),
});

export const PreviewInput = style({
  height: toRem(10),
  borderRadius: toRem(4),
  marginTop: toRem(2),
});
