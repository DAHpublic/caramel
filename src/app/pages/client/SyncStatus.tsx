/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { ReactNode, useCallback, useEffect, useState } from 'react';
import { Box, config, ContainerColor as ContainerColorType, Line, Text } from 'folds';
import type { GetSyncOK } from 'neurone/lib/api/matrix/client/v3/sync';
import { ContainerColor } from '../../styles/ContainerColor.css';
import { SyncValue } from '../../../client/sync';
import { useClient } from '../../hooks/useClient';
import { getAttemptDelaySec, useRecoveryAttempt } from '../../hooks/useRecoveryAttempt';
import { useSecondsCountdown } from '../../hooks/useSecondsCountdown';
import { useNetworkOnlineCallback } from '../../hooks/useNetwork';
import { t } from '../../i18n';

type StatusBarProps = {
  variant: ContainerColorType;
  children: ReactNode;
};
function StatusBar({ variant, children }: StatusBarProps) {
  return (
    <Box direction="Column" shrink="No">
      <Box className={ContainerColor({ variant })} style={{ padding: `${config.space.S100} 0` }}>
        {children}
      </Box>
      <Line variant={variant} size="300" />
    </Box>
  );
}

function RecoverCountdownMessage({
  afterSeconds,
  onEnd,
}: {
  afterSeconds: number;
  onEnd: () => void;
}) {
  const countdownSec = useSecondsCountdown(afterSeconds, onEnd);

  return <span>{t('Reconnecting in {{count}} seconds…', { count: countdownSec })}</span>;
}

/**
 * Caramel: short sync hiccups are normal (tab in background, slow network).
 * Only show the bar if the state lasts a few seconds, so it doesn't flash
 * or look like an error while everything works.
 */
const STATUS_BAR_DELAY_MS = 4000;
function useDelayedFlag(active: boolean, delayMs: number): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!active) {
      setVisible(false);
      return undefined;
    }
    const timeout = setTimeout(() => setVisible(true), delayMs);
    return () => clearTimeout(timeout);
  }, [active, delayMs]);
  return visible;
}

// undefined | OK        | undefined | Error     | undefined | OK        | undefined | OK
// undefined | undefined | OK        | undefined | Error     | undefined | OK        | undefined
type StateData = {
  current: SyncValue;
  previous: SyncValue;
};

export function SyncStatus() {
  const ct = useClient();

  // Caramel: this component only mounts after the initial sync finished, so a
  // pending long-poll at mount time is not "connecting". Treat the unknown
  // previous state as OK, otherwise the bar showed for up to 30 seconds.
  const [stateData, setStateData] = useState<StateData>(() => {
    const current = ct.sync.observable.read;
    return {
      current,
      previous: current === undefined ? [undefined, {} as GetSyncOK] : undefined,
    };
  });

  useEffect(() => {
    const unsubscribe = ct.sync.observable.subscribe((syncValue) => {
      setStateData((data) => ({
        current: syncValue,
        previous: data.current,
      }));
    });

    return () => {
      unsubscribe();
    };
  }, [ct]);

  const [previousError] = stateData.previous ?? [];
  const [currentError, currentResult] = stateData.current ?? [];
  if (currentError) {
    console.error(currentError);
  }

  const connecting = stateData.previous === undefined && stateData.current === undefined;
  const recovering = previousError && stateData.current === undefined;

  const recoverAttempt = useRecoveryAttempt(!!currentError, !!currentResult);

  const handleRecover = useCallback(() => ct.sync.controller.recover(), [ct]);

  useNetworkOnlineCallback(handleRecover);

  const showConnecting = useDelayedFlag(connecting, STATUS_BAR_DELAY_MS);
  const showRecovering = useDelayedFlag(!!recovering, STATUS_BAR_DELAY_MS);
  const showError = useDelayedFlag(!!currentError, STATUS_BAR_DELAY_MS);

  if (connecting) {
    if (!showConnecting) return null;
    return (
      <StatusBar variant="SurfaceVariant">
        <Box grow="Yes" alignItems="Center" justifyContent="Center">
          <Text size="T200" priority="300">
            {t('Connecting to the server…')}
          </Text>
        </Box>
      </StatusBar>
    );
  }

  if (recovering) {
    if (!showRecovering) return null;
    return (
      <StatusBar variant="Warning">
        <Box grow="Yes" alignItems="Center" justifyContent="Center">
          <Text size="T200">
            <b>{t('Connection lost. Reconnecting…')}</b>
          </Text>
        </Box>
      </StatusBar>
    );
  }

  if (currentError) {
    if (!showError) return null;
    return (
      <StatusBar variant="Critical">
        <Box grow="Yes" alignItems="Center" justifyContent="Center" gap="400">
          <Text size="T200">
            {t('Connection lost.')}{' '}
            <RecoverCountdownMessage
              afterSeconds={getAttemptDelaySec(recoverAttempt)}
              onEnd={handleRecover}
            />
          </Text>
          <Box
            style={{ cursor: 'pointer' }}
            as="button"
            type="button"
            gap="100"
            onClick={() => handleRecover()}
          >
            <Text as="a" size="B300">
              {t('Retry now')}
            </Text>
          </Box>
        </Box>
      </StatusBar>
    );
  }

  return null;
}
