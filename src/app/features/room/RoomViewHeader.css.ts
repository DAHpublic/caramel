/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const HeaderTopic = style({
  ':hover': {
    cursor: 'pointer',
    opacity: config.opacity.P500,
    textDecoration: 'underline',
  },
});

export const HeaderChannelIcon = style({
  flexShrink: 0,
  opacity: config.opacity.P300,
});

export const HeaderDivider = style({
  flexShrink: 0,
  width: toRem(1),
  height: toRem(24),
  backgroundColor: color.Surface.ContainerLine,
});
