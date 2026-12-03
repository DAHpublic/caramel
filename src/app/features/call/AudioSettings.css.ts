/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { style, styleVariants } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

export const Meter = style({
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: toRem(2),
  width: '100%',
  minWidth: toRem(48),
});

export const MeterSize = styleVariants({
  small: { height: toRem(4) },
  medium: { height: toRem(8) },
  large: { height: toRem(14) },
});

export const MeterSegment = style({
  flex: 1,
  height: '100%',
  borderRadius: toRem(2),
  backgroundColor: color.SurfaceVariant.ContainerLine,
  transition: 'background-color 60ms linear',
  selectors: {
    '&[data-lit="low"]': { backgroundColor: color.Success.Main },
    '&[data-lit="mid"]': { backgroundColor: color.Warning.Main },
    '&[data-lit="high"]': { backgroundColor: color.Critical.Main },
  },
});

export const MeterOff = style({
  opacity: 0.4,
});

export const AudioCard = style({
  padding: config.space.S400,
});

export const DeviceButton = style({
  width: '100%',
  justifyContent: 'space-between',
});

export const DeviceMenu = style({
  maxWidth: toRem(320),
  maxHeight: toRem(280),
  overflowY: 'auto',
});

export const HintOk = style({ color: color.Success.Main });
export const HintWarn = style({ color: color.Warning.Main });
export const HintError = style({ color: color.Critical.Main });

export const InlineMeter = style({
  width: toRem(56),
});

export const SpeakingRing = style({
  borderRadius: '50%',
  boxShadow: `0 0 0 ${toRem(2)} ${color.Success.Main}`,
  transition: 'box-shadow 80ms ease-out',
});
