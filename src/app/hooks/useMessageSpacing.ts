/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { useMemo } from 'react';
import { MessageSpacing } from '../state/settings';
import { t } from '../i18n';

export type MessageSpacingItem = {
  name: string;
  spacing: MessageSpacing;
};

export const useMessageSpacingItems = (): MessageSpacingItem[] =>
  useMemo(
    () => [
      {
        spacing: '0',
        name: t('None'),
      },
      {
        spacing: '100',
        name: t('Ultra Small'),
      },
      {
        spacing: '200',
        name: t('Extra Small'),
      },
      {
        spacing: '300',
        name: t('Small'),
      },
      {
        spacing: '400',
        name: t('Normal'),
      },
      {
        spacing: '500',
        name: t('Large'),
      },
    ],
    []
  );
