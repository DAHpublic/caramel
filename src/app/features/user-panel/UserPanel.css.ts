/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const UserPanel = style({
  flexShrink: 0,
  height: toRem(56),
  padding: `0 ${config.space.S200}`,
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S100,
  backgroundColor: `var(--cm-panel, ${color.Background.ContainerHover})`,
  color: color.Background.OnContainer,
});

export const UserButton = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  flexGrow: 1,
  minWidth: 0,
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S200,
  padding: `${toRem(4)} ${toRem(4)}`,
  borderRadius: config.radii.R300,
  selectors: {
    '&:hover, &[aria-pressed=true]': {
      backgroundColor: color.Background.ContainerActive,
    },
    '&:focus-visible': {
      outline: `${config.borderWidth.B400} solid ${color.Other.FocusRing}`,
    },
  },
});

export const UserText = style({
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  lineHeight: 1.15,
});

export const MutedIcon = style({
  color: color.Critical.Main,
});
