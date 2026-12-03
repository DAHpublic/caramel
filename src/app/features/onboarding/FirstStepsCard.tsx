import React, { useEffect, useState } from 'react';
import { Box, config, Icon, IconButton, Icons, Text, color, toRem } from 'folds';
import { useClient } from '../../hooks/useClient';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useCallEmbed } from '../../hooks/useCallEmbed';
import { getNotificationState, usePermissionState } from '../../hooks/usePermission';
import { Modal500 } from '../../components/Modal500';
import { Settings, SettingsPages } from '../settings';
import { t } from '../../i18n';

type FirstStepsState = {
  dismissed?: boolean;
  voiceTried?: boolean;
};

const storageKey = (userId: string) => `caramel_first_steps_${userId}`;

const readState = (userId: string): FirstStepsState => {
  try {
    const raw = localStorage.getItem(storageKey(userId));
    return raw ? (JSON.parse(raw) as FirstStepsState) : {};
  } catch {
    return {};
  }
};

const writeState = (userId: string, state: FirstStepsState) => {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(state));
  } catch {
    // ignore: the card just comes back next time
  }
};

type StepProps = {
  done: boolean;
  showHint?: boolean;
  title: string;
  hint: string;
  onClick?: () => void;
};
function Step({ done, showHint, title, hint, onClick }: StepProps) {
  const content = (
    <Box gap="200" alignItems="Start">
      <Box
        shrink="No"
        alignItems="Center"
        justifyContent="Center"
        style={{
          width: toRem(18),
          height: toRem(18),
          marginTop: toRem(1),
          borderRadius: '50%',
          background: done ? color.Success.Main : 'transparent',
          border: done
            ? 'none'
            : `${config.borderWidth.B400} solid ${color.Secondary.ContainerLine}`,
          color: color.Success.OnMain,
        }}
      >
        {done && <Icon size="50" src={Icons.Check} />}
      </Box>
      <Box direction="Column" grow="Yes">
        <Text
          size="T300"
          priority={done ? '300' : '500'}
          style={{ textDecoration: done ? 'line-through' : undefined }}
        >
          {title}
        </Text>
        {!done && showHint && (
          <Text size="T200" priority="300">
            {hint}
          </Text>
        )}
      </Box>
    </Box>
  );

  if (done || !onClick) return content;
  return (
    <Box
      as="button"
      type="button"
      onClick={onClick}
      style={{
        textAlign: 'left',
        cursor: 'pointer',
        background: 'none',
        border: 'none',
        padding: 0,
        color: 'inherit',
      }}
    >
      {content}
    </Box>
  );
}

/**
 * Caramel: a small checklist for new members at the bottom of the channel
 * list. It disappears by itself once everything is done, or when closed.
 */
export function FirstStepsCard() {
  const ct = useClient();
  const { userId } = ct.session;
  const profile = useUserProfile(userId);
  const callEmbed = useCallEmbed();
  const permission = usePermissionState('notifications', getNotificationState());
  const [state, setState] = useState<FirstStepsState>(() => readState(userId));
  const [settingsPage, setSettingsPage] = useState<SettingsPages>();

  useEffect(() => {
    if (callEmbed && !state.voiceTried) {
      const next = { ...state, voiceTried: true };
      setState(next);
      writeState(userId, next);
    }
  }, [callEmbed, state, userId]);

  const hasAvatar = !!profile?.avatarUrl;
  const notificationsDecided = !('Notification' in window) || permission !== 'prompt';
  const voiceTried = !!state.voiceTried;
  const doneCount = [hasAvatar, notificationsDecided, voiceTried].filter(Boolean).length;

  if (state.dismissed || doneCount === 3) return null;

  const handleDismiss = () => {
    const next = { ...state, dismissed: true };
    setState(next);
    writeState(userId, next);
  };

  return (
    <Box
      direction="Column"
      gap="200"
      shrink="No"
      style={{
        margin: config.space.S200,
        padding: config.space.S300,
        borderRadius: config.radii.R400,
        background: color.SurfaceVariant.Container,
        border: `${config.borderWidth.B300} solid ${color.SurfaceVariant.ContainerLine}`,
      }}
    >
      <Box alignItems="Center" gap="200">
        <Box direction="Column" grow="Yes">
          <Text size="H6">{t('First steps')}</Text>
          <Text size="T200" priority="300">
            {t('{{done}} of {{total}} done', { done: doneCount, total: 3 })}
          </Text>
        </Box>
        <IconButton
          size="300"
          radii="300"
          variant="SurfaceVariant"
          aria-label={t('Hide')}
          title={t('Hide')}
          onClick={handleDismiss}
        >
          <Icon size="100" src={Icons.Cross} />
        </IconButton>
      </Box>
      <Step
        done={hasAvatar}
        showHint
        title={t('Upload a profile picture')}
        hint={t('So your friends recognise you right away.')}
        onClick={() => setSettingsPage(SettingsPages.AccountPage)}
      />
      <Step
        done={notificationsDecided}
        showHint={hasAvatar}
        title={t('Allow notifications')}
        hint={t('So you notice when someone writes to you.')}
        onClick={() => window.Notification?.requestPermission()}
      />
      <Step
        done={voiceTried}
        showHint={hasAvatar && notificationsDecided}
        title={t('Join a voice channel')}
        hint={t('Click a channel with a speaker icon, like "Lounge".')}
      />
      {settingsPage !== undefined && (
        <Modal500 requestClose={() => setSettingsPage(undefined)}>
          <Settings initialPage={settingsPage} requestClose={() => setSettingsPage(undefined)} />
        </Modal500>
      )}
    </Box>
  );
}
