/*
Caramel – based on Cinny (Copyright 2021-present Ajay Bura)
SPDX-License-Identifier: AGPL-3.0-only

Caramel themes. Every theme is generated from a small palette so that all
hover / active / line shades stay consistent (see src/app/theme/themeData.ts).

Layout mapping (used throughout the app):
  rail            – server rail on the far left (extra CSS var --cm-rail, set below)
  Background      – channel list, member list, headers of side panels
  Surface         – main chat area
  SurfaceVariant  – message composer, cards, inputs
*/

import { createTheme, globalStyle } from '@vanilla-extract/css';
import { color } from 'folds';
import { themePalettes } from './app/theme/palettes';
import { makeExtraVars, makeThemeData } from './app/theme/themeData';

/** Generated theme class per palette id. */
export const themeClasses: Record<string, string> = {};

themePalettes.forEach((p) => {
  themeClasses[p.id] = createTheme(color, makeThemeData(p), p.id);

  /** Each theme's root classes (see useTheme.ts) include `cm-<palette id>`. */
  globalStyle(`.cm-${p.id}`, { vars: makeExtraVars(p) });
});
