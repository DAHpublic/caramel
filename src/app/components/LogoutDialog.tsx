/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { forwardRef, useCallback } from 'react';
import { Dialog, Header, config, Box, Text, Button, Spinner, color } from 'folds';
import { AsyncStatus, useAsyncCallback } from '../hooks/useAsyncCallback';
import { useClient } from '../hooks/useClient';
import { InfoCard } from './info-card';
import { useCrossSigning } from '../hooks/useCrossSigning';
import {
  useDeviceVerificationStatus,
  VerificationStatus,
} from '../hooks/useDeviceVerificationStatus';
import { t } from '../i18n';

type LogoutDialogProps = {
  handleClose: () => void;
};
export const LogoutDialog = forwardRef<HTMLDivElement, LogoutDialogProps>(
  ({ handleClose }, ref) => {
    const ct = useClient();
    const hasEncryptedRoom = ct.encryptedRooms.read.size > 0;
    const crossSigning = useCrossSigning();

    const verificationStatus = useDeviceVerificationStatus(ct.session.userId, ct.session.deviceId);

    const [logoutState, logout] = useAsyncCallback<void, Error, []>(
      useCallback(async () => {
        await ct.logout();
      }, [ct])
    );

    const ongoingLogout = logoutState.status === AsyncStatus.Loading;

    return (
      <Dialog variant="Surface" ref={ref}>
        <Header
          style={{
            padding: `0 ${config.space.S200} 0 ${config.space.S400}`,
            borderBottomWidth: config.borderWidth.B300,
          }}
          variant="Surface"
          size="500"
        >
          <Box grow="Yes">
            <Text size="H4">{t('Logout')}</Text>
          </Box>
        </Header>
        <Box style={{ padding: config.space.S400 }} direction="Column" gap="400">
          {hasEncryptedRoom &&
            (crossSigning ? (
              verificationStatus === VerificationStatus.Unverified && (
                <InfoCard
                  variant="Critical"
                  title={t('Unverified Device')}
                  description={t(
                    'Verify your device before logging out to save your encrypted messages.'
                  )}
                />
              )
            ) : (
              <InfoCard
                variant="Critical"
                title={t('Alert')}
                description={t(
                  'Enable device verification or export your encrypted data from settings to avoid losing access to your messages.'
                )}
              />
            ))}
          <Text priority="400">{t('You’re about to log out. Are you sure?')}</Text>
          {logoutState.status === AsyncStatus.Error && (
            <Text style={{ color: color.Critical.Main }} size="T300">
              {t('Failed to logout!')} {logoutState.error.message}
            </Text>
          )}
          <Box direction="Column" gap="200">
            <Button
              variant="Critical"
              onClick={logout}
              disabled={ongoingLogout}
              before={ongoingLogout && <Spinner variant="Critical" fill="Solid" size="200" />}
            >
              <Text size="B400">{t('Logout')}</Text>
            </Button>
            <Button variant="Secondary" fill="Soft" onClick={handleClose} disabled={ongoingLogout}>
              <Text size="B400">{t('Cancel')}</Text>
            </Button>
          </Box>
        </Box>
      </Dialog>
    );
  }
);
