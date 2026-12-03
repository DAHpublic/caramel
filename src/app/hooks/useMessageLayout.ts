/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { useMemo } from 'react';
import { MessageLayout } from '../state/settings';
import { t } from '../i18n';

export type MessageLayoutItem = {
  name: string;
  layout: MessageLayout;
};

export const useMessageLayoutItems = (): MessageLayoutItem[] =>
  useMemo(
    () => [
      {
        layout: MessageLayout.Modern,
        name: t('Modern'),
      },
      {
        layout: MessageLayout.Compact,
        name: t('Compact'),
      },
      {
        layout: MessageLayout.Bubble,
        name: t('Bubble'),
      },
    ],
    []
  );
