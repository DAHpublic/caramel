/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

The user panel at the bottom of the channel list, like Discord's:
avatar + name + status on the left, microphone, headphones and settings
on the right. Microphone / headphones control the running voice call;
without a call they set what you start with when you join one.
*/

import React, { MouseEventHandler, useState } from 'react';
import {
  Avatar,
  Box,
  config,
  Icon,
  IconButton,
  Icons,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Text,
  toRem,
  Tooltip,
  TooltipProvider,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { useClient } from '../../hooks/useClient';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useUserProfile } from '../../hooks/useUserProfile';
import { usePresenceLabel, useUserPresence } from '../../hooks/useUserPresence';
import { getMxIdLocalPart } from '../../utils/matrix';
import { nameInitials } from '../../utils/common';
import { mxcToHttp } from '../../../client/mxcToHttp';
import { UserAvatar } from '../../components/user-avatar';
import { AvatarPresence, PresenceBadge } from '../../components/presence';
import { Modal500 } from '../../components/Modal500';
import { Settings } from '../settings';
import { stopPropagation } from '../../utils/keyboard';
import { useCallEmbed } from '../../hooks/useCallEmbed';
import { CallEmbed, useCallControlState } from '../../plugins/call';
import { useCallPreferences } from '../../state/hooks/callPreferences';
import { AccountSwitcher } from '../../pages/client/sidebar/SettingsTab';
import { VoiceConnectedPanel } from './VoiceConnectedPanel';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import * as css from './UserPanel.css';
import { t } from '../../i18n';

type PanelButtonProps = {
  label: string;
  icon: typeof Icons[keyof typeof Icons];
  muted?: boolean;
  onClick: MouseEventHandler<HTMLButtonElement>;
  pressed?: boolean;
};
function PanelButton({ label, icon, muted, onClick, pressed }: PanelButtonProps) {
  return (
    <TooltipProvider
      position="Top"
      tooltip={
        <Tooltip>
          <Text size="T200">{label}</Text>
        </Tooltip>
      }
    >
      {(triggerRef) => (
        <IconButton
          ref={triggerRef}
          size="300"
          radii="300"
          variant="Background"
          aria-label={label}
          aria-pressed={pressed}
          onClick={onClick}
        >
          <Icon className={muted ? css.MutedIcon : undefined} size="200" src={icon} filled />
        </IconButton>
      )}
    </TooltipProvider>
  );
}

type AudioButtonsProps = {
  microphone: boolean;
  sound: boolean;
  toggleMicrophone: () => void;
  toggleSound: () => void;
};
function AudioButtons({ microphone, sound, toggleMicrophone, toggleSound }: AudioButtonsProps) {
  return (
    <>
      <PanelButton
        label={microphone ? 'Mute' : 'Unmute'}
        icon={microphone ? Icons.Mic : Icons.MicMute}
        muted={!microphone}
        onClick={toggleMicrophone}
      />
      <PanelButton
        label={sound ? 'Deafen' : 'Undeafen'}
        icon={sound ? Icons.Headphone : Icons.HeadphoneMute}
        muted={!sound}
        onClick={toggleSound}
      />
    </>
  );
}

function CallAudioButtons({ callEmbed }: { callEmbed: CallEmbed }) {
  const { microphone, sound } = useCallControlState(callEmbed.control);
  return (
    <AudioButtons
      microphone={microphone}
      sound={sound}
      toggleMicrophone={() => callEmbed.control.toggleMicrophone()}
      toggleSound={() => callEmbed.control.toggleSound()}
    />
  );
}

function PreferenceAudioButtons() {
  const { microphone, sound, toggleMicrophone, toggleSound } = useCallPreferences();
  return (
    <AudioButtons
      microphone={microphone}
      sound={sound}
      toggleMicrophone={toggleMicrophone}
      toggleSound={toggleSound}
    />
  );
}

export function UserPanel() {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const { userId, baseUrl } = ct.session;
  const profile = useUserProfile(userId);
  const presence = useUserPresence(userId);
  const presenceLabel = usePresenceLabel();
  const callEmbed = useCallEmbed();
  const mobile = useScreenSizeContext() === ScreenSize.Mobile;

  const [settings, setSettings] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<RectCords>();
  const [switcherAnchor, setSwitcherAnchor] = useState<RectCords>();

  const username = getMxIdLocalPart(userId) ?? userId;
  const displayName = profile?.displayName ?? username;
  const avatarUrl = profile?.avatarUrl
    ? mxcToHttp(baseUrl, profile.avatarUrl, useAuthentication).thumbnail({
        width: 96,
        height: 96,
        method: 'crop',
      })
    : undefined;
  const statusText = presence?.status || (presence ? presenceLabel[presence.presence] : username);

  const handleOpenMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    const cords = evt.currentTarget.getBoundingClientRect();
    setMenuAnchor((current) => (current ? undefined : cords));
  };

  const openSettings = () => {
    setMenuAnchor(undefined);
    setSettings(true);
  };

  return (
    <>
      <VoiceConnectedPanel />
      <div className={css.UserPanel}>
        <button
          type="button"
          className={css.UserButton}
          onClick={handleOpenMenu}
          aria-pressed={!!menuAnchor}
          aria-label={t('User menu')}
        >
          <AvatarPresence
            variant="Background"
            badge={presence && <PresenceBadge presence={presence.presence} size="200" />}
          >
            <Avatar size="300" radii="Pill">
              <UserAvatar
                userId={userId}
                src={avatarUrl}
                alt={displayName}
                renderFallback={() => <Text size="H6">{nameInitials(displayName)}</Text>}
              />
            </Avatar>
          </AvatarPresence>
          <span className={css.UserText}>
            <Text as="span" size="T300" truncate>
              <b>{displayName}</b>
            </Text>
            <Text as="span" size="T200" priority="300" truncate>
              {statusText}
            </Text>
          </span>
        </button>
        <Box shrink="No" alignItems="Center">
          {callEmbed ? <CallAudioButtons callEmbed={callEmbed} /> : <PreferenceAudioButtons />}
          {/* Caramel: on phones settings live in the "You" tab of the tab bar. */}
          {!mobile && (
            <PanelButton
              label={t('User Settings')}
              icon={Icons.Setting}
              onClick={openSettings}
              pressed={settings}
            />
          )}
        </Box>

        <PopOut
          anchor={menuAnchor}
          position="Top"
          align="Start"
          offset={8}
          content={
            <FocusTrap
              focusTrapOptions={{
                initialFocus: false,
                returnFocusOnDeactivate: false,
                onDeactivate: () => setMenuAnchor(undefined),
                clickOutsideDeactivates: true,
                isKeyForward: (evt: KeyboardEvent) => evt.key === 'ArrowDown',
                isKeyBackward: (evt: KeyboardEvent) => evt.key === 'ArrowUp',
                escapeDeactivates: stopPropagation,
              }}
            >
              <Menu style={{ maxWidth: toRem(220), width: '100vw' }}>
                <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
                  <MenuItem
                    size="300"
                    radii="300"
                    onClick={openSettings}
                    after={<Icon size="100" src={Icons.Setting} />}
                  >
                    <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                      {t('User Settings')}
                    </Text>
                  </MenuItem>
                  <MenuItem
                    size="300"
                    radii="300"
                    after={<Icon size="100" src={Icons.ArrowUpDown} />}
                    onClick={(evt) => {
                      const cords = evt.currentTarget.getBoundingClientRect();
                      setSwitcherAnchor((current) => (current ? undefined : cords));
                    }}
                    aria-pressed={!!switcherAnchor}
                  >
                    <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                      {t('Switch Accounts')}
                    </Text>
                  </MenuItem>
                </Box>
              </Menu>
            </FocusTrap>
          }
        />
        {switcherAnchor && (
          <AccountSwitcher
            cords={switcherAnchor}
            requestClose={() => {
              setMenuAnchor(undefined);
              setSwitcherAnchor(undefined);
            }}
          />
        )}
        {settings && (
          <Modal500 requestClose={() => setSettings(false)}>
            <Settings requestClose={() => setSettings(false)} />
          </Modal500>
        )}
      </div>
    </>
  );
}
