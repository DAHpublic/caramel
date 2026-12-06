import React, { useEffect, useState } from 'react';
import { Box, Button, config, Icon, IconButton, Icons, Line, Text } from 'folds';
import { ContainerColor } from '../../styles/ContainerColor.css';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { t } from '../../i18n';
import { getNotificationState, usePermissionState } from '../../hooks/usePermission';

const DISMISS_KEY = 'caramel_install_hint_dismissed';
const NOTIFICATION_DISMISS_KEY = 'caramel_notification_banner_dismissed';

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const readFlag = (key: string): boolean => {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
};

const isStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const isIOS = (): boolean =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/**
 * Caramel: on phones, suggest adding Caramel to the home screen. It then opens
 * full screen like an app (the web app already ships a manifest).
 */
export function InstallAppHint() {
  const screenSize = useScreenSizeContext();
  const [dismissed, setDismissed] = useState(() => readFlag(DISMISS_KEY));
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent>();
  const notificationPermission = usePermissionState('notifications', getNotificationState());
  // The notification banner asks first; only one hint at a time on a small screen.
  const notificationBannerPending =
    'Notification' in window &&
    notificationPermission === 'prompt' &&
    !readFlag(NOTIFICATION_DISMISS_KEY);

  useEffect(() => {
    const handler = (evt: Event) => {
      evt.preventDefault();
      setInstallEvent(evt as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (screenSize !== ScreenSize.Mobile || dismissed || isStandalone()) return null;
  if (notificationBannerPending) return null;
  const ios = isIOS();
  if (!installEvent && !ios) return null;

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // ignore
    }
  };

  const handleInstall = () => {
    if (!installEvent) return;
    installEvent.prompt();
    installEvent.userChoice.finally(handleDismiss);
  };

  return (
    <Box direction="Column" shrink="No" data-safe-top-banner="SurfaceVariant">
      <Box
        className={ContainerColor({ variant: 'SurfaceVariant' })}
        alignItems="Center"
        gap="200"
        style={{
          padding: `${config.space.S100} ${config.space.S200} ${config.space.S100} ${config.space.S300}`,
        }}
      >
        <Icon size="100" src={Icons.Download} />
        <Text size="T300" truncate style={{ flexGrow: 1, minWidth: 0 }}>
          {ios ? t('Install: Share → "Add to Home Screen"') : t('Use Caramel as an app?')}
        </Text>
        {!ios && (
          <Button
            size="300"
            radii="300"
            variant="Primary"
            onClick={handleInstall}
            style={{ flexShrink: 0 }}
          >
            <Text size="B300">{t('Install')}</Text>
          </Button>
        )}
        <IconButton
          size="300"
          radii="300"
          aria-label={t('Not now')}
          title={t('Not now')}
          onClick={handleDismiss}
        >
          <Icon size="100" src={Icons.Cross} />
        </IconButton>
      </Box>
      <Line variant="SurfaceVariant" size="300" />
    </Box>
  );
}
