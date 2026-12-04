/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import React from 'react';
import { Box, Icon, Icons, Text } from 'folds';
import { ThemePalette, themePalettes } from '../../theme/palettes';
import { useCustomTheme } from '../../hooks/useTheme';
import * as css from './ThemePreview.css';
import { t } from '../../i18n';

export function MiniPreview({ palette: p }: { palette: ThemePalette }) {
  const muted = `${p.text}55`;
  return (
    <div className={css.Preview} aria-hidden>
      <div className={css.PreviewRail} style={{ background: p.rail }}>
        <span className={css.PreviewDot} style={{ background: p.primary }} />
        <span className={css.PreviewDot} style={{ background: muted }} />
        <span className={css.PreviewDot} style={{ background: muted }} />
      </div>
      <div className={css.PreviewNav} style={{ background: p.background }}>
        <span className={css.PreviewLine} style={{ background: p.text, width: '80%' }} />
        <span className={css.PreviewLine} style={{ background: muted, width: '60%' }} />
        <span className={css.PreviewLine} style={{ background: muted, width: '70%' }} />
        <span className={css.PreviewLine} style={{ background: muted, width: '50%' }} />
      </div>
      <div className={css.PreviewChat} style={{ background: p.surface }}>
        <span className={css.PreviewLine} style={{ background: muted, width: '70%' }} />
        <span className={css.PreviewLine} style={{ background: p.primary, width: '40%' }} />
        <span className={css.PreviewLine} style={{ background: muted, width: '55%' }} />
        <span className={css.PreviewInput} style={{ background: p.surfaceVariant }} />
      </div>
    </div>
  );
}

type ThemePreviewPickerProps = {
  selectedId: string;
  onSelect: (themeId: string) => void;
  disabled?: boolean;
};

/** Visual theme chooser: one mini preview card per Caramel theme. */
export function ThemePreviewPicker({ selectedId, onSelect, disabled }: ThemePreviewPickerProps) {
  const customTheme = useCustomTheme();
  const palettes = customTheme.palette ? [...themePalettes, customTheme.palette] : themePalettes;
  return (
    <div className={css.ThemeGrid} role="group" aria-label={t('Theme')}>
      {palettes.map((palette) => {
        const selected = palette.id === selectedId;
        return (
          <button
            key={palette.id}
            type="button"
            className={css.ThemeCard}
            aria-pressed={selected}
            aria-disabled={disabled}
            onClick={disabled ? undefined : () => onSelect(palette.id)}
          >
            <MiniPreview palette={palette} />
            <Box alignItems="Center" gap="100">
              {selected && <Icon size="100" src={Icons.Check} filled />}
              <Text size="T300" truncate>
                {t(palette.name)}
              </Text>
            </Box>
          </button>
        );
      })}
    </div>
  );
}
