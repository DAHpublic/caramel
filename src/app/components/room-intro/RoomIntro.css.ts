/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style } from '@vanilla-extract/css';
import { color, toRem } from 'folds';

export const ChannelIntroIcon = style({
  width: toRem(68),
  height: toRem(68),
  borderRadius: '50%',
  display: 'grid',
  placeItems: 'center',
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
});
