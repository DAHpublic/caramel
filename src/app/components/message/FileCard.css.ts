/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const FileCard = style({
  padding: `${config.space.S300} ${config.space.S300}`,
  minWidth: toRem(240),
});

export const FileIcon = style({
  position: 'relative',
  width: toRem(36),
  height: toRem(40),
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: color.Primary.Main,
});

export const FileExt = style({
  position: 'absolute',
  bottom: 0,
  left: '50%',
  transform: 'translateX(-50%)',
  padding: `0 ${toRem(3)}`,
  borderRadius: toRem(3),
  fontSize: toRem(8),
  fontWeight: 700,
  lineHeight: toRem(12),
  letterSpacing: '0.03em',
  textTransform: 'uppercase',
  backgroundColor: color.Primary.Main,
  color: color.Primary.OnMain,
  maxWidth: toRem(36),
  overflow: 'hidden',
  whiteSpace: 'nowrap',
});

export const FileName = style({
  color: 'var(--tc-link)',
  fontWeight: 500,
});
