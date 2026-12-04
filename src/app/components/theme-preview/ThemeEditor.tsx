/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Editor for the user's own theme. Every color comes from the Catppuccin
Frappé palette (https://catppuccin.com/palette/, MIT License).
*/

import React, { useState } from 'react';
import { Box, Button, Text } from 'folds';
import { useSetting } from '../../state/hooks/settings';
import {
  CustomThemeRole,
  customThemeRoles,
  defaultCustomTheme,
  makeCustomPalette,
  normalizeCustomTheme,
} from '../../theme/palettes';
import { FrappeColorName, frappe, frappeColorNames, frappeLabels } from '../../theme/frappe';
import { MiniPreview } from './ThemePreview';
import * as css from './ThemePreview.css';
import { t } from '../../i18n';

const roleLabels: Record<CustomThemeRole, string> = {
  rail: 'Server bar',
  background: 'Channel list',
  surface: 'Chat area',
  surfaceVariant: 'Input fields and cards',
  text: 'Text',
  primary: 'Accent color',
  success: 'Online and success',
  warning: 'Away and warnings',
  critical: 'Do not disturb and errors',
};

type SwatchPickerProps = {
  role: CustomThemeRole;
  value: FrappeColorName;
  onChange: (value: FrappeColorName) => void;
};

function SwatchPicker({ role, value, onChange }: SwatchPickerProps) {
  return (
    <div className={css.SwatchGrid} role="radiogroup" aria-label={t(roleLabels[role])}>
      {frappeColorNames.map((name) => (
        <button
          key={name}
          type="button"
          role="radio"
          aria-checked={name === value}
          aria-label={frappeLabels[name]}
          title={`${frappeLabels[name]} ${frappe[name]}`}
          className={css.Swatch}
          style={{ background: frappe[name] }}
          onClick={() => onChange(name)}
        />
      ))}
    </div>
  );
}

type ThemeEditorProps = {
  /** Called when the user wants to use the custom theme right away. */
  onUse: () => void;
  active: boolean;
  disabled?: boolean;
};

export function ThemeEditor({ onUse, active, disabled }: ThemeEditorProps) {
  const [storedConfig, setStoredConfig] = useSetting('customTheme');
  const config = normalizeCustomTheme(storedConfig);
  const palette = makeCustomPalette(config);
  const [openRole, setOpenRole] = useState<CustomThemeRole | undefined>('primary');

  const setRole = (role: CustomThemeRole, value: FrappeColorName) =>
    setStoredConfig({ ...config, [role]: value });

  return (
    <Box direction="Column" gap="300">
      <div className={css.EditorLayout}>
        <Box direction="Column" gap="300">
          <MiniPreview palette={palette} />
          <Box gap="200" wrap="Wrap">
            <Button
              size="300"
              radii="300"
              variant="Primary"
              disabled={active || disabled}
              onClick={onUse}
            >
              <Text size="B300">{active ? t('In use') : t('Use')}</Text>
            </Button>
            <Button
              size="300"
              radii="300"
              variant="Secondary"
              fill="Soft"
              onClick={() => setStoredConfig({ ...defaultCustomTheme })}
            >
              <Text size="B300">{t('Reset')}</Text>
            </Button>
          </Box>
        </Box>
        <div className={css.RoleList}>
          {customThemeRoles.map((role) => {
            const open = openRole === role;
            const colorName = config[role];
            return (
              <div key={role}>
                <button
                  type="button"
                  className={css.RoleButton}
                  aria-expanded={open}
                  onClick={() => setOpenRole(open ? undefined : role)}
                  style={{ width: '100%' }}
                >
                  <span className={css.RoleSwatch} style={{ background: frappe[colorName] }} />
                  <Box grow="Yes">
                    <Text size="T300">{t(roleLabels[role])}</Text>
                  </Box>
                  <Text size="T200" priority="300">
                    {frappeLabels[colorName]}
                  </Text>
                </button>
                {open && (
                  <SwatchPicker
                    role={role}
                    value={colorName}
                    onChange={(value) => setRole(role, value)}
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
      <Text size="T200" priority="300">
        {t('Colors: Catppuccin Frappé palette (catppuccin.com, MIT License).')}
      </Text>
    </Box>
  );
}
