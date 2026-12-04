/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Applies a palette at runtime as inline CSS variables on <html>. Used for the
custom theme, whose colors are only known in the browser.
*/

import { color } from 'folds';
import { ThemePalette } from './palettes';
import { makeExtraVars, makeThemeData } from './themeData';

type Tree = { [key: string]: string | Tree };

/** `var(--abc)` → `--abc` */
const varName = (ref: string): string | undefined => ref.match(/^var\((--[^,)]+)/)?.[1];

const collectVars = (contract: Tree, values: Tree): [string, string][] =>
  Object.keys(contract).flatMap((key): [string, string][] => {
    const ref = contract[key];
    const value = values[key];
    if (typeof ref === 'string' && typeof value === 'string') {
      const name = varName(ref);
      return name ? [[name, value]] : [];
    }
    if (typeof ref === 'object' && typeof value === 'object') return collectVars(ref, value);
    return [];
  });

export const paletteToCssVars = (p: ThemePalette): Record<string, string> => {
  const vars = collectVars(color as unknown as Tree, makeThemeData(p) as unknown as Tree);
  return { ...Object.fromEntries(vars), ...makeExtraVars(p) };
};

let appliedVars: string[] = [];

export const clearRuntimeTheme = (el: HTMLElement = document.documentElement) => {
  appliedVars.forEach((name) => el.style.removeProperty(name));
  appliedVars = [];
};

export const applyRuntimeTheme = (p: ThemePalette, el: HTMLElement = document.documentElement) => {
  clearRuntimeTheme(el);
  const vars = paletteToCssVars(p);
  Object.entries(vars).forEach(([name, value]) => el.style.setProperty(name, value));
  appliedVars = Object.keys(vars);
};
