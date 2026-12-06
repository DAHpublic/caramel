import React, { useState } from 'react';
import { Box, Button, config, Icon, IconButton, Icons, Line, Text } from 'folds';
import { ContainerColor } from '../../styles/ContainerColor.css';
import { getNotificationState, usePermissionState } from '../../hooks/usePermission';
import { useSetting } from '../../state/hooks/settings';
import { t } from '../../i18n';

const DISMISS_KEY = 'caramel_notification_banner_dismissed';

const readDismissed = (): boolean => {
  try {
    return localStorage.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
};

/**
 * Caramel: browsers only show message notifications after the user allowed
 * them once. Instead of hiding that switch in the settings, ask politely at
 * the top of the app (like Discord does) until the user decides.
 */
export function NotificationPermissionBanner() {
  const permission = usePermissionState('notifications', getNotificationState());
  const [showNotifications] = useSetting('showNotifications');
  const [dismissed, setDismissed] = useState(readDismissed);

  if (!('Notification' in window) || permission !== 'prompt' || !showNotifications || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore: the banner then comes back next time, which is fine
    }
  };

  const handleEnable = () => {
    window.Notification.requestPermission().finally(handleDismiss);
  };

  return (
    <Box direction="Column" shrink="No" data-safe-top-banner="Primary">
      <Box
        className={ContainerColor({ variant: 'Primary' })}
        alignItems="Center"
        gap="200"
        style={{
          padding: `${config.space.S100} ${config.space.S200} ${config.space.S100} ${config.space.S300}`,
        }}
      >
        <Icon size="100" src={Icons.Bell} />
        <Text size="T300" truncate style={{ flexGrow: 1, minWidth: 0 }}>
          {t('Get notifications?')}
        </Text>
        <Button
          size="300"
          radii="300"
          variant="Primary"
          fill="Soft"
          outlined
          onClick={handleEnable}
          style={{ flexShrink: 0 }}
        >
          <Text size="B300">{t('Allow')}</Text>
        </Button>
        <IconButton
          size="300"
          radii="300"
          variant="Primary"
          aria-label={t('Not now')}
          title={t('Not now')}
          onClick={handleDismiss}
        >
          <Icon size="100" src={Icons.Cross} />
        </IconButton>
      </Box>
      <Line variant="Primary" size="300" />
    </Box>
  );
}
