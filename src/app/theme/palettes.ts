/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Base palettes of all Caramel themes. The full folds color tokens are
generated from these in src/colors.css.ts. Kept as a plain module so the
settings UI can render theme previews from the same values.
*/

import chroma from 'chroma-js';
import { FrappeColorName, frappe, isFrappeColorName } from './frappe';

export type ThemePalette = {
  id: string;
  name: string;
  dark: boolean;
  /** Server rail on the far left (darkest area). */
  rail: string;
  background: string;
  surface: string;
  surfaceVariant: string;
  text: string;
  primary: string;
  onPrimary: string;
  secondary: string;
  onSecondary: string;
  success: string;
  warning: string;
  critical: string;
};

/** Discord classic: the colors your friends already know. Default theme. */
export const discordPalette: ThemePalette = {
  id: 'discord-theme',
  name: 'Discord',
  rail: '#1E1F22',
  dark: true,
  background: '#2B2D31',
  surface: '#313338',
  surfaceVariant: '#383A40',
  text: '#DBDEE1',
  primary: '#5865F2',
  onPrimary: '#FFFFFF',
  secondary: '#F2F3F5',
  onSecondary: '#1E1F22',
  success: '#23A55A',
  warning: '#F0B232',
  critical: '#F23F43',
};

/** Caramel Light: bright and calm, with a caramel accent. */
export const lightPalette: ThemePalette = {
  id: 'light-theme',
  name: 'Light',
  rail: '#E4E0DA',
  dark: false,
  background: '#F2F0ED',
  surface: '#FFFFFF',
  surfaceVariant: '#EDEAE6',
  text: '#2A2522',
  primary: '#B8661F',
  onPrimary: '#FFFFFF',
  secondary: '#2A2522',
  onSecondary: '#FFFFFF',
  success: '#1F8A4C',
  warning: '#A86400',
  critical: '#D22D3A',
};

/** Caramel Dark: neutral graphite with a caramel accent. */
export const darkPalette: ThemePalette = {
  id: 'dark-theme',
  name: 'Dark',
  rail: '#141416',
  dark: true,
  background: '#1C1C1E',
  surface: '#232326',
  surfaceVariant: '#2D2D31',
  text: '#ECEAE8',
  primary: '#E39A4F',
  onPrimary: '#1A1209',
  secondary: '#ECEAE8',
  onSecondary: '#1C1C1E',
  success: '#3DBA74',
  warning: '#F0B232',
  critical: '#F0565C',
};

/** Schokolade (formerly "Venyl"): black, dark brown and cream, like a box of pralines. */
export const schokoladePalette: ThemePalette = {
  id: 'schokolade-theme',
  name: 'Schokolade',
  rail: '#120E0C',
  dark: true,
  background: '#2A1D16',
  surface: '#33241B',
  surfaceVariant: '#3F2D22',
  text: '#F3EBDD',
  primary: '#EADBC0',
  onPrimary: '#140F0C',
  secondary: '#F3EBDD',
  onSecondary: '#140F0C',
  success: '#8DBB78',
  warning: '#E2AA5C',
  critical: '#E2725E',
};

/** Classic: cream white paper with black ink and brown accents. */
export const classicPalette: ThemePalette = {
  id: 'classic-theme',
  name: 'Classic',
  rail: '#E4D9C5',
  dark: false,
  background: '#F2EBDD',
  surface: '#FBF8F1',
  surfaceVariant: '#EFE7D8',
  text: '#1B1714',
  primary: '#7B4A2B',
  onPrimary: '#FFFFFF',
  secondary: '#1B1714',
  onSecondary: '#FBF8F1',
  success: '#2E7D4F',
  warning: '#946000',
  critical: '#B3362E',
};

/** Pick the readable one of two colors on top of a background. */
const readableOn = (background: string, a: string, b: string): string =>
  chroma.contrast(background, a) >= chroma.contrast(background, b) ? a : b;

/** Catppuccin Frappé base with one accent color. */
const frappePalette = (id: string, name: string, accent: string): ThemePalette => ({
  id,
  name,
  rail: frappe.crust,
  dark: true,
  background: frappe.mantle,
  surface: frappe.base,
  surfaceVariant: frappe.surface0,
  text: frappe.text,
  primary: accent,
  onPrimary: frappe.crust,
  secondary: frappe.text,
  onSecondary: frappe.crust,
  success: frappe.green,
  warning: frappe.yellow,
  critical: frappe.red,
});

export const frappeMauvePalette = frappePalette('frappe-mauve-theme', 'Frappé Mauve', frappe.mauve);
export const frappeBluePalette = frappePalette('frappe-blue-theme', 'Frappé Blue', frappe.blue);
export const frappePeachPalette = frappePalette('frappe-peach-theme', 'Frappé Peach', frappe.peach);
export const frappeTealPalette = frappePalette('frappe-teal-theme', 'Frappé Teal', frappe.teal);

export const themePalettes: ThemePalette[] = [
  discordPalette,
  lightPalette,
  darkPalette,
  classicPalette,
  schokoladePalette,
  frappeMauvePalette,
  frappeBluePalette,
  frappePeachPalette,
  frappeTealPalette,
];

/** Theme ids that were renamed. Stored settings are moved over on load. */
export const renamedThemeIds: Record<string, string> = {
  'venyl-theme': schokoladePalette.id,
};

export const migrateThemeId = (id: string | undefined): string | undefined =>
  id ? renamedThemeIds[id] ?? id : id;

/* ---------- Custom theme built from Frappé colors ---------- */

export const CUSTOM_THEME_ID = 'custom-theme';

export type CustomThemeRole =
  | 'rail'
  | 'background'
  | 'surface'
  | 'surfaceVariant'
  | 'text'
  | 'primary'
  | 'success'
  | 'warning'
  | 'critical';

export type CustomThemeConfig = Record<CustomThemeRole, FrappeColorName>;

export const customThemeRoles: CustomThemeRole[] = [
  'rail',
  'background',
  'surface',
  'surfaceVariant',
  'text',
  'primary',
  'success',
  'warning',
  'critical',
];

export const defaultCustomTheme: CustomThemeConfig = {
  rail: 'crust',
  background: 'mantle',
  surface: 'base',
  surfaceVariant: 'surface0',
  text: 'text',
  primary: 'mauve',
  success: 'green',
  warning: 'yellow',
  critical: 'red',
};

/** Fill gaps / drop unknown values, so broken stored settings never crash the app. */
export const normalizeCustomTheme = (value: unknown): CustomThemeConfig => {
  const input = (typeof value === 'object' && value) || {};
  const result = { ...defaultCustomTheme };
  customThemeRoles.forEach((role) => {
    const v = (input as Record<string, unknown>)[role];
    if (isFrappeColorName(v)) result[role] = v;
  });
  return result;
};

export const makeCustomPalette = (config: CustomThemeConfig): ThemePalette => {
  const c = (role: CustomThemeRole) => frappe[config[role]];
  const surface = c('surface');
  const text = c('text');
  const primary = c('primary');
  return {
    id: CUSTOM_THEME_ID,
    name: 'Custom theme',
    dark: chroma(surface).luminance() < 0.3,
    rail: c('rail'),
    background: c('background'),
    surface,
    surfaceVariant: c('surfaceVariant'),
    text,
    primary,
    onPrimary: readableOn(primary, frappe.crust, '#FFFFFF'),
    secondary: text,
    onSecondary: readableOn(text, frappe.crust, '#FFFFFF'),
    success: c('success'),
    warning: c('warning'),
    critical: c('critical'),
  };
};
