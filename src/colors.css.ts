/*
Caramel – based on Cinny (Copyright 2021-present Ajay Bura)
SPDX-License-Identifier: AGPL-3.0-only

Caramel themes. Every theme is generated from a small palette so that all
hover / active / line shades stay consistent.

Layout mapping (used throughout the app):
  rail            – server rail on the far left (extra CSS var --cm-rail, set below)
  Background      – channel list, member list, headers of side panels
  Surface         – main chat area
  SurfaceVariant  – message composer, cards, inputs
*/

import { createTheme, globalStyle } from '@vanilla-extract/css';
import { color } from 'folds';
import chroma from 'chroma-js';
import {
  ThemePalette,
  darkPalette,
  discordPalette,
  lightPalette,
  themePalettes,
  venylPalette,
} from './app/theme/palettes';

const mix = (a: string, b: string, ratio: number): string =>
  chroma.mix(a, b, ratio, 'rgb').hex().toUpperCase();

/** Container shades: each step moves the base a little towards the text color. */
const container = (base: string, text: string, steps = [0, 0.05, 0.1, 0.15]) => ({
  Container: mix(base, text, steps[0]),
  ContainerHover: mix(base, text, steps[1]),
  ContainerActive: mix(base, text, steps[2]),
  ContainerLine: mix(base, text, steps[3]),
  OnContainer: text,
});

/** Accent shades for Primary / Success / Warning / Critical. */
const accent = (main: string, onMain: string, p: ThemePalette) => {
  const pressTowards = '#000000';
  const containerBase = mix(p.surface, main, p.dark ? 0.22 : 0.16);
  return {
    Main: main.toUpperCase(),
    MainHover: mix(main, pressTowards, 0.1),
    MainActive: mix(main, pressTowards, 0.18),
    MainLine: mix(main, pressTowards, 0.24),
    OnMain: onMain.toUpperCase(),
    Container: containerBase,
    ContainerHover: mix(containerBase, main, 0.1),
    ContainerActive: mix(containerBase, main, 0.18),
    ContainerLine: mix(containerBase, main, 0.26),
    OnContainer: p.dark ? mix(main, '#FFFFFF', 0.45) : mix(main, '#000000', 0.45),
  };
};

const makeThemeData = (p: ThemePalette) => ({
  Background: container(p.background, p.text, [0, 0.06, 0.11, 0.08]),
  Surface: container(p.surface, p.text, [0, 0.04, 0.08, 0.08]),
  SurfaceVariant: container(p.surfaceVariant, p.text, [0, 0.05, 0.1, 0.12]),
  Primary: accent(p.primary, p.onPrimary, p),
  Secondary: {
    Main: p.secondary,
    MainHover: mix(p.secondary, p.onSecondary, 0.1),
    MainActive: mix(p.secondary, p.onSecondary, 0.15),
    MainLine: mix(p.secondary, p.onSecondary, 0.2),
    OnMain: p.onSecondary,
    Container: mix(p.surfaceVariant, p.text, 0.1),
    ContainerHover: mix(p.surfaceVariant, p.text, 0.15),
    ContainerActive: mix(p.surfaceVariant, p.text, 0.2),
    ContainerLine: mix(p.surfaceVariant, p.text, 0.25),
    OnContainer: p.text,
  },
  Success: accent(p.success, '#FFFFFF', p),
  Warning: accent(p.warning, p.dark ? '#1A1A1A' : '#FFFFFF', p),
  Critical: accent(p.critical, '#FFFFFF', p),
  Other: p.dark
    ? {
        FocusRing: 'rgba(255, 255, 255, 0.5)',
        Shadow: 'rgba(0, 0, 0, 0.6)',
        Overlay: 'rgba(0, 0, 0, 0.75)',
      }
    : {
        FocusRing: 'rgba(0, 0, 0, 0.5)',
        Shadow: 'rgba(0, 0, 0, 0.16)',
        Overlay: 'rgba(0, 0, 0, 0.5)',
      },
});

export const discordTheme = createTheme(color, makeThemeData(discordPalette));
export const caramelLightTheme = createTheme(color, makeThemeData(lightPalette));
export const caramelDarkTheme = createTheme(color, makeThemeData(darkPalette));
export const venylTheme = createTheme(color, makeThemeData(venylPalette));

/**
 * Extra Caramel tokens that folds does not know about. Each theme's
 * root classes (see useTheme.ts) include `cm-<palette id>`.
 */
themePalettes.forEach((p) => {
  globalStyle(`.cm-${p.id}`, {
    vars: {
      '--cm-rail': p.rail,
      '--cm-panel': mix(p.background, p.rail, 0.45),
      '--cm-rail-pill': p.dark ? '#FFFFFF' : p.text,
      '--cm-online': p.success,
      '--cm-idle': p.warning,
      '--cm-dnd': p.critical,
    },
  });
});
