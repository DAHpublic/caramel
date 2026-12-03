/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

"Voice Connected" box above the user panel, like Discord's: shows which
voice channel you are in, lets you jump back to it, toggle camera and
screen sharing, and disconnect.
*/

import React, { useCallback } from 'react';
import { Box, Icon, IconButton, Icons, Spinner, Text, Tooltip, TooltipProvider } from 'folds';
import { CallEmbed, useCallControlState } from '../../plugins/call';
import { useCallEmbed, useCallJoined } from '../../hooks/useCallEmbed';
import { useRoomNavigate } from '../../hooks/useRoomNavigate';
import { useGetRoomName } from '../../hooks/storage/useGetRoomName';
import { useRoomHeroes } from '../../hooks/storage/useRoomHeros';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { MicLevelMeter } from '../call/MicLevelMeter';
import { ElementCallSetting, useElementCallSetting } from '../../plugins/call/mediaSettings';
import * as css from './UserPanel.css';
import { t } from '../../i18n';

function ToolButton({
  label,
  icon,
  active,
  danger,
  onClick,
  disabled,
}: {
  label: string;
  icon: typeof Icons[keyof typeof Icons];
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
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
          variant={danger ? 'Critical' : 'Background'}
          fill={danger ? 'Soft' : 'None'}
          aria-label={label}
          aria-pressed={active}
          disabled={disabled}
          onClick={onClick}
        >
          <Icon size="200" src={icon} filled={active} />
        </IconButton>
      )}
    </TooltipProvider>
  );
}

function VoiceConnected({ callEmbed }: { callEmbed: CallEmbed }) {
  const joined = useCallJoined(callEmbed);
  const { video, screenshare, microphone } = useCallControlState(callEmbed.control);
  const [audioInput] = useElementCallSetting(ElementCallSetting.AudioInput);
  const getRoomName = useGetRoomName(useRoomHeroes());
  const { navigateRoom } = useRoomNavigate();
  const { roomId } = callEmbed;
  const name = getRoomName(roomId) ?? roomId;

  const [hangupState, hangup] = useAsyncCallback(
    useCallback(() => callEmbed.hangup(), [callEmbed])
  );
  const leaving =
    hangupState.status === AsyncStatus.Loading || hangupState.status === AsyncStatus.Success;

  return (
    <div className={css.VoicePanel}>
      <Box alignItems="Center" gap="200">
        <button
          type="button"
          className={css.VoiceInfo}
          onClick={() => navigateRoom(roomId)}
          title={t('Go to voice channel')}
        >
          <Box alignItems="Center" gap="100">
            {joined ? (
              <Icon className={css.VoiceOk} size="100" src={Icons.VolumeHigh} filled />
            ) : (
              <Spinner size="50" variant="Warning" />
            )}
            <Text as="span" size="L400" className={joined ? css.VoiceOk : css.VoiceWait} truncate>
              {joined ? t('Voice Connected') : t('Connecting…')}
            </Text>
          </Box>
          <Text as="span" size="T200" priority="300" truncate>
            {name}
          </Text>
        </button>
        <ToolButton
          label={t('Disconnect')}
          icon={Icons.PhoneDown}
          danger
          disabled={leaving}
          onClick={hangup}
        />
      </Box>
      {joined && (
        <Box alignItems="Center" gap="200" title={t('Your microphone level')}>
          <Icon
            className={microphone ? undefined : css.MutedIcon}
            size="50"
            src={microphone ? Icons.Mic : Icons.MicMute}
          />
          <Box grow="Yes">
            <MicLevelMeter deviceId={audioInput} active={microphone} size="small" segments={16} />
          </Box>
        </Box>
      )}
      <Box gap="100">
        <ToolButton
          label={video ? t('Turn Off Camera') : t('Turn On Camera')}
          icon={video ? Icons.VideoCamera : Icons.VideoCameraMute}
          active={video}
          disabled={!joined}
          onClick={() => callEmbed.control.toggleVideo()}
        />
        <ToolButton
          label={screenshare ? t('Stop Sharing') : t('Share Your Screen')}
          icon={Icons.ScreenShare}
          active={screenshare}
          disabled={!joined}
          onClick={() => callEmbed.control.toggleScreenshare()}
        />
      </Box>
    </div>
  );
}

export function VoiceConnectedPanel() {
  const callEmbed = useCallEmbed();
  if (!callEmbed) return null;
  return <VoiceConnected callEmbed={callEmbed} />;
}
