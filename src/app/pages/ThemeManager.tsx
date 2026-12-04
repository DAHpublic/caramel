/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { ReactNode, useEffect } from 'react';
import { configClass, varsClass } from 'folds';
import { DefaultTheme, ThemeContextProvider, useActiveTheme } from '../hooks/useTheme';
import { useSetting } from '../state/hooks/settings';
import { ContainerColor } from '../styles/ContainerColor.css';
import { applyRuntimeTheme, clearRuntimeTheme } from '../theme/runtimeTheme';

export const useUnauthThemeManager = () => {
  useEffect(() => {
    document.documentElement.className = '';
    document.documentElement.classList.add(
      configClass,
      varsClass,
      ...ContainerColor({ variant: 'Background' }).split(' ')
    );
    // Caramel: always greet people with the familiar Discord colors before login.
    clearRuntimeTheme();
    document.documentElement.classList.add(...DefaultTheme.classNames);
  }, []);
};

export function AuthRouteThemeManager({ children }: { children: ReactNode }) {
  const activeTheme = useActiveTheme();
  const [monochromeMode] = useSetting('monochromeMode');

  useEffect(() => {
    document.documentElement.className = '';
    document.documentElement.classList.add(
      configClass,
      varsClass,
      ...ContainerColor({ variant: 'Background' }).split(' ')
    );

    document.documentElement.classList.add(...activeTheme.classNames);
    if (activeTheme.palette) applyRuntimeTheme(activeTheme.palette);
    else clearRuntimeTheme();

    if (monochromeMode) {
      document.documentElement.style.filter = 'grayscale(1)';
    } else {
      document.documentElement.style.filter = '';
    }
  }, [activeTheme, monochromeMode]);

  return <ThemeContextProvider value={activeTheme}>{children}</ThemeContextProvider>;
}
