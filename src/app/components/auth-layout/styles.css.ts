/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { keyframes, style } from '@vanilla-extract/css';
import { recipe } from '@vanilla-extract/recipes';
import { DefaultReset, color, config, toRem } from 'folds';

export const AuthLayout = style({
  minHeight: '100%',
  backgroundColor: color.Background.Container,
  color: color.Background.OnContainer,
  padding: config.space.S400,
  paddingBottom: 0,
  position: 'relative',
  isolation: 'isolate',
  // Caramel: a soft glow in the theme accent behind the card.
  selectors: {
    '&::before': {
      content: '',
      position: 'absolute',
      inset: 0,
      zIndex: -1,
      pointerEvents: 'none',
      background: `radial-gradient(ellipse 60% 45% at 50% 40%, color-mix(in srgb, ${color.Primary.Main} 22%, transparent), transparent 70%)`,
    },
  },
});

const cardIn = keyframes({
  from: { opacity: 0, transform: 'translateY(8px) scale(0.98)' },
});

export const AuthCard = style({
  '@media': {
    '(prefers-reduced-motion: no-preference)': {
      animation: `${cardIn} 260ms cubic-bezier(0.2, 0.8, 0.2, 1)`,
    },
  },
  maxWidth: toRem(460),
  width: '100%',
  backgroundColor: color.Surface.Container,
  color: color.Surface.OnContainer,
  borderRadius: config.radii.R500,
  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.28), 0 2px 8px rgba(0, 0, 0, 0.12)',
  border: `${config.borderWidth.B300} solid ${color.Surface.ContainerLine}`,
  overflow: 'hidden',
});

export const AuthLogo = recipe({
  base: [
    DefaultReset,
    {
      width: toRem(26),
      height: toRem(26),

      borderRadius: '50%',
    },
  ],
  variants: {
    large: {
      true: {
        width: toRem(48),
        height: toRem(48),
      },
    },
  },
});

export const AuthHeader = style({
  paddingLeft: config.space.S400,
  paddingRight: config.space.S300,
  borderBottomWidth: config.borderWidth.B300,
});

export const AuthCardContent = style({
  maxWidth: toRem(402),
  width: '100%',
  margin: 'auto',
  padding: config.space.S400,
  paddingTop: config.space.S700,
  paddingBottom: toRem(44),
  gap: toRem(44),
});

export const AuthFooter = style({
  padding: config.space.S200,
});
