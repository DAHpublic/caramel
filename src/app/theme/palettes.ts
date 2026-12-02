/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Base palettes of all Caramel themes. The full folds color tokens are
generated from these in src/colors.css.ts. Kept as a plain module so the
settings UI can render theme previews from the same values.
*/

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

/** Venyl: black like a record, dark brown like its label, cream like the sleeve. */
export const venylPalette: ThemePalette = {
  id: 'venyl-theme',
  name: 'Venyl',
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

export const themePalettes: ThemePalette[] = [
  discordPalette,
  lightPalette,
  darkPalette,
  venylPalette,
];
