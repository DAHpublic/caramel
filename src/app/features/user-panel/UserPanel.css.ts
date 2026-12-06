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
  // Caramel: keep the buttons clear of the rounded screen corner on phones
  paddingRight: `calc(${config.space.S200} + var(--safe-bottom, 0px) / 4)`,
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

export const VoicePanel = style({
  flexShrink: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: config.space.S100,
  padding: `${config.space.S200} ${config.space.S200} ${config.space.S100}`,
  backgroundColor: `var(--cm-panel, ${color.Background.ContainerHover})`,
  borderBottom: `${config.borderWidth.B300} solid ${color.Background.ContainerLine}`,
});

export const VoiceInfo = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  flexGrow: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  gap: toRem(2),
  padding: `${toRem(2)} ${toRem(4)}`,
  borderRadius: config.radii.R300,
  selectors: {
    '&:hover': { backgroundColor: color.Background.ContainerActive },
    '&:focus-visible': { outline: `${config.borderWidth.B400} solid ${color.Other.FocusRing}` },
  },
});

export const VoiceOk = style({ color: color.Success.Main });
export const VoiceWait = style({ color: color.Warning.Main });
