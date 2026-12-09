/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const CategoryButton = style({
  flexGrow: 1,
});
export const CategoryButtonIcon = style({
  opacity: config.opacity.P400,
});

export const ThreadNavItems = style({
  marginLeft: toRem(27.5),
  marginBottom: config.space.S100,

  position: 'relative',

  selectors: {
    '&::before': {
      content: '',
      display: 'block',
      borderLeft: `${config.borderWidth.B500} solid ${color.Background.ContainerLine}`,

      position: 'absolute',
      top: 0,
      left: toRem(-8),
      bottom: toRem(20),
    },
  },
});

export const ThreadNavItem = style({
  position: 'relative',
  minHeight: toRem(28),
  paddingLeft: toRem(4),

  selectors: {
    '&::before': {
      content: '',
      display: 'block',
      border: `0 solid ${color.Background.ContainerLine}`,
      borderLeftWidth: config.borderWidth.B500,
      borderBottomWidth: config.borderWidth.B500,

      borderBottomLeftRadius: toRem(4),
      width: toRem(8),
      height: toRem(8),

      position: 'absolute',
      top: '50%',
      left: toRem(-8),
      transform: `translateY(calc(-50% - ${toRem(3)}))`,
    },
  },
});

export const ThreadViewMoreChip = style({
  marginLeft: toRem(8),
  marginBottom: config.space.S200,
});

// Caramel: Discord-like unread marker. The pill sits in the panel gutter, left
// of the channel row, and grows a little when the row is hovered.
export const RoomNavItem = style({
  position: 'relative',
  transition: 'background-color 120ms ease, color 120ms ease',
});

export const UnreadPill = style({
  position: 'absolute',
  left: toRem(-8),
  top: '50%',
  width: toRem(4),
  height: toRem(8),
  marginTop: toRem(-4),
  borderRadius: '0 4px 4px 0',
  backgroundColor: color.Background.OnContainer,
  transition: 'height 150ms ease, margin-top 150ms ease',
  pointerEvents: 'none',
  selectors: {
    [`${RoomNavItem}:hover &`]: {
      height: toRem(16),
      marginTop: toRem(-8),
    },
  },
});
