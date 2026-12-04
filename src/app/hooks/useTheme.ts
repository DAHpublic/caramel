/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { onDarkFontWeight, onLightFontWeight } from '../../config.css';
import { themeClasses } from '../../colors.css';
import { useSetting } from '../state/hooks/settings';
import { t } from '../i18n';
import {
  CUSTOM_THEME_ID,
  ThemePalette,
  discordPalette,
  lightPalette,
  makeCustomPalette,
  migrateThemeId,
  normalizeCustomTheme,
  themePalettes,
} from '../theme/palettes';

export enum ThemeKind {
  Light = 'light',
  Dark = 'dark',
}

export type Theme = {
  id: string;
  kind: ThemeKind;
  classNames: string[];
  /** Only set for the custom theme: its colors are applied at runtime. */
  palette?: ThemePalette;
};

const kindClassNames = (dark: boolean): string[] =>
  dark ? ['dark-theme', onDarkFontWeight, 'prism-dark'] : [onLightFontWeight, 'prism-light'];

const paletteTheme = (p: ThemePalette): Theme => ({
  id: p.id,
  kind: p.dark ? ThemeKind.Dark : ThemeKind.Light,
  classNames: [`cm-${p.id}`, themeClasses[p.id], ...kindClassNames(p.dark)],
});

export const builtInThemes: Theme[] = themePalettes.map(paletteTheme);

/** Discord classic colors. Default theme of Caramel. */
export const DiscordTheme: Theme = paletteTheme(discordPalette);
export const LightTheme: Theme = paletteTheme(lightPalette);

export const DefaultTheme = DiscordTheme;

/** The user's own theme, built from Catppuccin Frappé colors in the settings. */
export const useCustomTheme = (): Theme => {
  const [customTheme] = useSetting('customTheme');
  return useMemo(() => {
    const palette = makeCustomPalette(normalizeCustomTheme(customTheme));
    return {
      id: CUSTOM_THEME_ID,
      kind: palette.dark ? ThemeKind.Dark : ThemeKind.Light,
      // Base classes of a built-in theme keep things sane until the runtime vars apply.
      classNames: [
        'cm-custom-theme',
        themeClasses[palette.dark ? discordPalette.id : lightPalette.id],
        ...kindClassNames(palette.dark),
      ],
      palette,
    };
  }, [customTheme]);
};

export const useThemes = (): Theme[] => {
  const customTheme = useCustomTheme();
  return useMemo(() => [...builtInThemes, customTheme], [customTheme]);
};

export const useThemeNames = (): Record<string, string> =>
  useMemo(() => {
    const names: Record<string, string> = {};
    themePalettes.forEach((p) => {
      names[p.id] = t(p.name);
    });
    names[CUSTOM_THEME_ID] = t('Custom theme');
    return names;
  }, []);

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
  const [storedThemeId] = useSetting('themeId');
  const [storedLightThemeId] = useSetting('lightThemeId');
  const [storedDarkThemeId] = useSetting('darkThemeId');
  const themeId = migrateThemeId(storedThemeId);
  const lightThemeId = migrateThemeId(storedLightThemeId);
  const darkThemeId = migrateThemeId(storedDarkThemeId);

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
