/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { useMemo } from 'react';
import { Presence } from 'neurone/lib/api/types';
import { useClient } from './useClient';
import { useObservableValuePromise } from './useObservableValue';
import { PresenceObject } from '../../client/storage/collections';
import { t } from '../i18n';

export type UserPresence = {
  presence: Presence;
  status?: string;
  active: boolean;
  lastActiveTs?: number;
};

const getUserPresence = (user: PresenceObject): UserPresence => ({
  presence: user.presence ?? 'offline',
  status: user.content.status_msg ?? undefined,
  active: user.content.currently_active ?? false,
  lastActiveTs: user.content.last_active_ago,
});

export const useUserPresence = (userId: string): UserPresence | undefined => {
  const ct = useClient();
  const presencePromise = useMemo(
    () => ct.storage.presence.observableRead.get(userId),
    [ct, userId]
  );
  const presenceResult = useObservableValuePromise(presencePromise);
  const presenceObj = presenceResult.value;

  return presenceObj ? getUserPresence(presenceObj) : undefined;
};

export const usePresenceLabel = (): Record<Presence, string> =>
  useMemo(
    () => ({
      online: t('Active'),
      unavailable: t('Busy'),
      offline: t('Away'),
    }),
    []
  );

/**
 * Caramel: presence of every known user, for Discord-style "Online / Offline"
 * grouping in the member list. Returns undefined while loading.
 */
export const useAllPresence = (): Map<string, Presence> | undefined => {
  const ct = useClient();
  const presencePromise = useMemo(() => ct.storage.presence.observableRead.getAll(), [ct]);
  const result = useObservableValuePromise(presencePromise);
  const entries = result.value;

  return useMemo(() => {
    if (!entries) return undefined;
    const map = new Map<string, Presence>();
    entries.forEach((entry) => map.set(entry.id, entry.presence ?? 'offline'));
    return map;
  }, [entries]);
};
