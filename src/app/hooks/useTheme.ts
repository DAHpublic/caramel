/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onDarkFontWeight, onLightFontWeight } from '../../config.css';
import { caramelDarkTheme, caramelLightTheme, discordTheme, venylTheme } from '../../colors.css';
import { useSetting } from '../state/hooks/settings';

export enum ThemeKind {
  Light = 'light',
  Dark = 'dark',
}

export type Theme = {
  id: string;
  kind: ThemeKind;
  classNames: string[];
};

/** Discord classic colors. Default theme of Caramel. */
export const DiscordTheme: Theme = {
  id: 'discord-theme',
  kind: ThemeKind.Dark,
  classNames: ['dark-theme', 'cm-discord-theme', discordTheme, onDarkFontWeight, 'prism-dark'],
};
export const LightTheme: Theme = {
  id: 'light-theme',
  kind: ThemeKind.Light,
  classNames: ['cm-light-theme', caramelLightTheme, onLightFontWeight, 'prism-light'],
};
export const DarkTheme: Theme = {
  id: 'dark-theme',
  kind: ThemeKind.Dark,
  classNames: ['dark-theme', 'cm-dark-theme', caramelDarkTheme, onDarkFontWeight, 'prism-dark'],
};
export const VenylTheme: Theme = {
  id: 'venyl-theme',
  kind: ThemeKind.Dark,
  classNames: ['dark-theme', 'cm-venyl-theme', venylTheme, onDarkFontWeight, 'prism-dark'],
};

export const DefaultTheme = DiscordTheme;

export const useThemes = (): Theme[] => {
  const themes: Theme[] = useMemo(() => [DiscordTheme, LightTheme, DarkTheme, VenylTheme], []);

  return themes;
};

export const useThemeNames = (): Record<string, string> =>
  useMemo(
    () => ({
      [DiscordTheme.id]: 'Discord',
      [LightTheme.id]: 'Light',
      [DarkTheme.id]: 'Dark',
      [VenylTheme.id]: 'Venyl',
    }),
    []
  );

export const useSystemThemeKind = (): ThemeKind => {
  const darkModeQueryList = useMemo(() => window.matchMedia('(prefers-color-scheme: dark)'), []);
  const [themeKind, setThemeKind] = useState<ThemeKind>(
    darkModeQueryList.matches ? ThemeKind.Dark : ThemeKind.Light
  );

  useEffect(() => {
    const handleMediaQueryChange = () => {
      setThemeKind(darkModeQueryList.matches ? ThemeKind.Dark : ThemeKind.Light);
    };

    darkModeQueryList.addEventListener('change', handleMediaQueryChange);
    return () => {
      darkModeQueryList.removeEventListener('change', handleMediaQueryChange);
    };
  }, [darkModeQueryList, setThemeKind]);

  return themeKind;
};

export const useActiveTheme = (): Theme => {
  const systemThemeKind = useSystemThemeKind();
  const themes = useThemes();
  const [systemTheme] = useSetting('useSystemTheme');
  const [themeId] = useSetting('themeId');
  const [lightThemeId] = useSetting('lightThemeId');
  const [darkThemeId] = useSetting('darkThemeId');

  if (!systemTheme) {
    const selectedTheme = themes.find((theme) => theme.id === themeId) ?? DefaultTheme;

    return selectedTheme;
  }

  const selectedTheme =
    systemThemeKind === ThemeKind.Dark
      ? themes.find((theme) => theme.id === darkThemeId) ?? DiscordTheme
      : themes.find((theme) => theme.id === lightThemeId) ?? LightTheme;

  return selectedTheme;
};

const ThemeContext = createContext<Theme | null>(null);
export const ThemeContextProvider = ThemeContext.Provider;

export const useTheme = (): Theme => {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('No theme provided!');
  }

  return theme;
};
