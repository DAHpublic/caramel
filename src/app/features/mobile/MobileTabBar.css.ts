/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

/*
 * The tab bar runs down to the screen edge and takes the bottom safe area
 * (home indicator) itself, so #root drops its bottom padding while it shows.
 * Only part of the inset is used as padding: the labels stay clear of the
 * home indicator without leaving a tall empty strip.
 */
export const TabBar = style({
  flexShrink: 0,
  display: 'flex',
  boxSizing: 'content-box',
  height: toRem(52),
  paddingBottom: 'calc(var(--safe-bottom, 0px) * 0.6)',
  marginLeft: 'calc(-1 * var(--safe-left, 0px))',
  marginRight: 'calc(-1 * var(--safe-right, 0px))',
  paddingLeft: 'var(--safe-left, 0px)',
  paddingRight: 'var(--safe-right, 0px)',
  backgroundColor: `var(--cm-rail, ${color.Background.Container})`,
  borderTop: `${config.borderWidth.B300} solid ${color.Background.ContainerLine}`,
  color: color.Background.OnContainer,
});

export const Tab = style({
  all: 'unset',
  boxSizing: 'border-box',
  cursor: 'pointer',
  flex: 1,
  minWidth: 0,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: toRem(3),
  position: 'relative',
  opacity: 0.62,
  WebkitTapHighlightColor: 'transparent',
  transition: 'opacity 120ms ease, color 120ms ease',
  selectors: {
    '&[aria-current=page]': {
      opacity: 1,
      color: color.Primary.Main,
    },
    '&:focus-visible': {
      outline: `2px solid ${color.Primary.Main}`,
      outlineOffset: '-4px',
      borderRadius: config.radii.R400,
    },
  },
});

export const TabLabel = style({
  fontSize: toRem(11),
  fontWeight: 600,
  lineHeight: 1,
});

export const TabIcon = style({
  position: 'relative',
  display: 'grid',
  placeItems: 'center',
  height: toRem(26),
});

export const TabDot = style({
  position: 'absolute',
  top: toRem(-2),
  right: toRem(-8),
  minWidth: toRem(16),
  height: toRem(16),
  padding: `0 ${toRem(4)}`,
  borderRadius: toRem(8),
  backgroundColor: color.Critical.Main,
  color: color.Critical.OnMain,
  fontSize: toRem(10),
  fontWeight: 700,
  display: 'grid',
  placeItems: 'center',
  boxShadow: `0 0 0 ${toRem(2)} var(--cm-rail, ${color.Background.Container})`,
});

export const TabAvatar = style({
  width: toRem(24),
  height: toRem(24),
});

globalStyle(`#root:has(.${TabBar})`, {
  paddingBottom: 0,
});
