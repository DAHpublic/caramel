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

/* ---------- Custom theme editor ---------- */

export const EditorLayout = style({
  display: 'grid',
  gridTemplateColumns: `minmax(${toRem(150)}, ${toRem(220)}) 1fr`,
  gap: config.space.S400,
  alignItems: 'start',
  '@media': {
    'screen and (max-width: 600px)': { gridTemplateColumns: '1fr' },
  },
});

export const RoleList = style({
  display: 'flex',
  flexDirection: 'column',
  gap: config.space.S100,
});

export const RoleButton = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S200,
  padding: `${config.space.S100} ${config.space.S200}`,
  borderRadius: config.radii.R300,
  border: `${config.borderWidth.B300} solid transparent`,
  selectors: {
    '&:hover': { backgroundColor: color.SurfaceVariant.ContainerHover },
    '&:focus-visible': { outline: `${config.borderWidth.B600} solid ${color.Other.FocusRing}` },
    '&[aria-expanded=true]': {
      borderColor: color.SurfaceVariant.ContainerLine,
      backgroundColor: color.SurfaceVariant.ContainerActive,
    },
  },
});

export const RoleSwatch = style({
  flexShrink: 0,
  width: toRem(20),
  height: toRem(20),
  borderRadius: config.radii.R300,
  boxShadow: `inset 0 0 0 ${config.borderWidth.B300} rgba(127, 127, 127, 0.5)`,
});

export const SwatchGrid = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${toRem(32)}, 1fr))`,
  gap: config.space.S200,
  padding: `${config.space.S200} ${config.space.S200} ${config.space.S300}`,
});

export const Swatch = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  aspectRatio: '1',
  borderRadius: '50%',
  boxShadow: `inset 0 0 0 ${config.borderWidth.B300} rgba(127, 127, 127, 0.45)`,
  transition: 'transform 100ms ease',
  selectors: {
    '&:hover': { transform: 'scale(1.12)' },
    '&:focus-visible': { outline: `${config.borderWidth.B600} solid ${color.Other.FocusRing}` },
    '&[aria-checked=true]': {
      outline: `${config.borderWidth.B600} solid ${color.Primary.Main}`,
      outlineOffset: toRem(2),
    },
  },
});
