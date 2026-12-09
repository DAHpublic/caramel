/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { ReactNode, RefObject, useMemo, useRef } from 'react';
import { Box, color, Icon, Icons, Scroll, Text, toRem } from 'folds';
import { useCallEmbed, useCallJoined, useCallEmbedPlacementSync } from '../../hooks/useCallEmbed';
import { ContainerColor } from '../../styles/ContainerColor.css';
import { PrescreenControls } from './PrescreenControls';
import { usePowerLevelsContext } from '../../hooks/usePowerLevels';
import { useRoom } from '../../hooks/useRoom';
import { useRoomCreators } from '../../hooks/useRoomCreators';
import { useRoomPermissions } from '../../hooks/useRoomPermissions';
import { StateEvent } from '../../../types/matrix/room';
import { useCallMembers, useCallSession } from '../../hooks/useCall';
import { CallStage } from './CallMemberCard';
import { useRoomHeroes } from '../../hooks/storage/useRoomHeros';
import { useGetRoomName } from '../../hooks/storage/useGetRoomName';
import * as css from './styles.css';
import { CallControls } from './CallControls';
import { useLivekitSupport } from '../../hooks/useLivekitSupport';
import { webRTCSupported } from '../../utils/rtc';
import { useClient } from '../../hooks/useClient';
import { CameraPreview } from './CameraPreview';
import { AudioSettingsCard } from './AudioSettingsCard';
import { useCallPreferences } from '../../state/hooks/callPreferences';
import { t } from '../../i18n';

function LivekitServerMissingMessage() {
  return (
    <Text style={{ margin: 'auto' }} size="T300" align="Center">
      {t('Your homeserver does not support calling.')}
    </Text>
  );
}

function WebRTCMissingError() {
  return (
    <Text style={{ margin: 'auto', color: color.Critical.Main }} size="L400" align="Center">
      {t('Your browser does not support WebRTC, which is required for calling.')}
    </Text>
  );
}

function JoinMessage({
  livekitSupported,
  rtcSupported,
}: {
  livekitSupported?: boolean;
  rtcSupported?: boolean;
}) {
  if (rtcSupported === false) {
    return <WebRTCMissingError />;
  }

  if (livekitSupported === false) {
    return <LivekitServerMissingMessage />;
  }

  // Caramel: the stage title already says whether anyone is here.
  return null;
}

function NoPermissionMessage() {
  return (
    <Text style={{ margin: 'auto' }} size="L400" align="Center">
      You don&#39;t have permission to join!
    </Text>
  );
}

function AlreadyInCallMessage() {
  return (
    <Text style={{ margin: 'auto', color: color.Warning.Main }} size="L400" align="Center">
      {t('Already in another call — End the current call to join!')}
    </Text>
  );
}

function CallPrescreen() {
  const ct = useClient();
  const roomId = useRoom();
  const livekitSupported = useLivekitSupport();
  const rtcSupported = webRTCSupported();

  const powerLevels = usePowerLevelsContext();
  const creators = useRoomCreators(roomId);

  const permissions = useRoomPermissions(creators, powerLevels);
  const hasPermission = permissions.stateEvent(StateEvent.GroupCallMemberPrefix, ct.session.userId);

  const callSession = useCallSession(roomId);
  const callMembers = useCallMembers(callSession);

  const users = useMemo(() => Array.from(new Set(callMembers.map((m) => m.userId))), [callMembers]);

  const hasParticipant = callMembers.length > 0;

  const callEmbed = useCallEmbed();
  const inOtherCall = callEmbed && callEmbed.roomId !== roomId;

  const canJoin = hasPermission && livekitSupported && rtcSupported;
  const { microphone } = useCallPreferences();
  const getRoomName = useGetRoomName(useRoomHeroes());

  const roomName = getRoomName(roomId) ?? '';
  let notice: ReactNode = null;
  if (inOtherCall) notice = <AlreadyInCallMessage />;
  else if (!hasPermission) notice = <NoPermissionMessage />;
  else if (rtcSupported === false || livekitSupported === false) {
    notice = <JoinMessage livekitSupported={livekitSupported} rtcSupported={rtcSupported} />;
  }

  // Caramel: Discord-like voice stage. Channel name on top, participants as
  // big tiles, then camera/audio setup and the join controls.
  return (
    <Scroll variant="Surface" hideTrack>
      <Box className={css.CallViewContent} alignItems="Center" justifyContent="Center">
        <Box style={{ maxWidth: toRem(760), width: '100%' }} direction="Column" gap="400">
          <Box className={css.StageHero} direction="Column" gap="200" alignItems="Center">
            <span className={css.StageHeroIcon}>
              <Icon size="500" src={Icons.VolumeHigh} />
            </span>
            <Text size="H3" priority="500" truncate style={{ maxWidth: '100%' }}>
              {roomName}
            </Text>
            <Text size="T300" priority="300">
              {hasParticipant
                ? t('{{count}} in voice', { count: users.length })
                : t('Voice chat’s empty — Be the first to hop in!')}
            </Text>
          </Box>
          {hasParticipant && <CallStage members={callMembers} />}
          <div className={css.StageSetup}>
            <CameraPreview />
            {canJoin && !inOtherCall && <AudioSettingsCard microphone={microphone} />}
          </div>
          <PrescreenControls canJoin={canJoin} />
          {notice && <Box className={css.StageNotice}>{notice}</Box>}
        </Box>
      </Box>
    </Scroll>
  );
}

type CallJoinedProps = {
  containerRef: RefObject<HTMLDivElement>;
  joined: boolean;
};
function CallJoined({ joined, containerRef }: CallJoinedProps) {
  const callEmbed = useCallEmbed();

  return (
    <Box grow="Yes" direction="Column">
      <Box grow="Yes" ref={containerRef} />
      {callEmbed && joined && <CallControls callEmbed={callEmbed} />}
    </Box>
  );
}

export function CallView() {
  const roomId = useRoom();
  const callContainerRef = useRef<HTMLDivElement>(null);
  useCallEmbedPlacementSync(callContainerRef);

  const callEmbed = useCallEmbed();
  const callJoined = useCallJoined(callEmbed);

  const currentJoined = callEmbed?.roomId === roomId && callJoined;

  return (
    <Box
      className={ContainerColor({ variant: 'Surface' })}
      style={{ minWidth: toRem(280) }}
      grow="Yes"
    >
      {!currentJoined && <CallPrescreen />}
      <CallJoined joined={currentJoined} containerRef={callContainerRef} />
    </Box>
  );
}
