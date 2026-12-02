/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const VoiceMemberList = style({
  listStyle: 'none',
  margin: 0,
  padding: `${toRem(2)} 0 ${toRem(4)} ${toRem(32)}`,
  gap: toRem(1),
});

export const VoiceMember = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: config.space.S200,
  padding: `${toRem(3)} ${config.space.S200}`,
  borderRadius: config.radii.R300,
  selectors: {
    '&:hover': {
      backgroundColor: color.Background.ContainerHover,
    },
    '&:focus-visible': {
      outline: `${config.borderWidth.B400} solid ${color.Other.FocusRing}`,
    },
  },
});

export const VoiceMemberAvatar = style({
  width: toRem(24),
  height: toRem(24),
  flexShrink: 0,
  transition: 'box-shadow 120ms ease-out',
});

export const Speaking = style({
  boxShadow: `0 0 0 ${toRem(2)} ${color.Background.Container}, 0 0 0 ${toRem(4)} ${
    color.Success.Main
  }`,
});
