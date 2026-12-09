/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const CallViewContent = style({
  padding: config.space.S400,
  paddingRight: 0,
  minHeight: '100%',
});

export const ControlCard = style({
  padding: config.space.S300,
});

export const ControlDivider = style({
  height: toRem(24),
});

export const CallMemberCard = style({
  padding: config.space.S300,
});

export const CallControlContainer = style({
  padding: config.space.S400,
});

export const PrescreenMessage = style({
  padding: config.space.S200,
});

/* ---------- Caramel: voice channel stage ---------- */
export const StageHero = style({
  textAlign: 'center',
  padding: `${config.space.S500} 0 ${config.space.S300}`,
});

export const StageHeroIcon = style({
  width: toRem(72),
  height: toRem(72),
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  margin: '0 auto',
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
});

export const CallStage = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fill, minmax(${toRem(140)}, 1fr))`,
  gap: config.space.S300,
  width: '100%',
});

export const CallMemberTile = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: config.space.S300,
  padding: `${config.space.S500} ${config.space.S300}`,
  borderRadius: config.radii.R500,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  minWidth: 0,
  transition: 'background-color 120ms ease, transform 140ms ease',
  selectors: {
    '&:hover': {
      backgroundColor: color.SurfaceVariant.ContainerHover,
    },
    '&:focus-visible': {
      outline: `2px solid ${color.Primary.Main}`,
      outlineOffset: '2px',
    },
  },
});

export const CallMemberTileAvatar = style({
  width: toRem(72),
  height: toRem(72),
});

export const CallMemberTileName = style({
  maxWidth: '100%',
});

export const StageNotice = style({
  padding: `${config.space.S300} ${config.space.S400}`,
  borderRadius: config.radii.R400,
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  border: `${config.borderWidth.B300} solid ${color.SurfaceVariant.ContainerLine}`,
});

export const StageSetup = style({
  display: 'grid',
  gridTemplateColumns: `repeat(auto-fit, minmax(${toRem(260)}, 1fr))`,
  gap: config.space.S300,
  alignItems: 'start',
  width: '100%',
});
