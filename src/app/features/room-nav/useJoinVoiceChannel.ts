import { useCallback } from 'react';
import { useAtomValue } from 'jotai';
import { useNavigate } from 'react-router-dom';
import { useClient } from '../../hooks/useClient';
import { useCallEmbed, useCallStart } from '../../hooks/useCallEmbed';
import { useCallPreferencesAtom } from '../../state/hooks/callPreferences';
import { useAutoDiscoveryInfo } from '../../hooks/useAutoDiscoveryInfo';
import { livekitSupport } from '../../hooks/useLivekitSupport';
import { webRTCSupported } from '../../utils/rtc';
import { getJoinRoomStateId } from '../../../client/storage/collections';
import { getPowerLevels } from '../../hooks/usePowerLevels';
import { getRoomPermissionsAPI } from '../../hooks/useRoomPermissions';
import { StateEvent } from '../../../types/matrix/room';

/**
 * Caramel: Discord-like voice channel join. Joins the call of `roomId` but
 * keeps the current page open. Leaves a running call in another channel first.
 * When joining is not possible here (no permission, no LiveKit or WebRTC), the
 * channel is opened instead (`fallback`: its path, or a callback) so the reason
 * is shown.
 */
export const useJoinVoiceChannel = () => {
  const ct = useClient();
  const navigate = useNavigate();
  const startCall = useCallStart();
  const callEmbed = useCallEmbed();
  const callPref = useAtomValue(useCallPreferencesAtom());
  const autoDiscoveryInfo = useAutoDiscoveryInfo();

  return useCallback(
    async (roomId: string, fallback: string | (() => void)) => {
      const powerLevelsStateObj = await ct.storage.joinRoomState.read.get(
        getJoinRoomStateId(roomId, StateEvent.RoomPowerLevels, '')
      );
      const powerLevels = getPowerLevels(powerLevelsStateObj);
      const creators = ct.roomToCreators.read.get(roomId);
      const permissions = getRoomPermissionsAPI(creators, powerLevels);

      const hasCallPermission = permissions.stateEvent(
        StateEvent.GroupCallMemberPrefix,
        ct.session.userId
      );

      if (!hasCallPermission || !livekitSupport(autoDiscoveryInfo) || !webRTCSupported()) {
        if (typeof fallback === 'string') navigate(fallback);
        else fallback();
        return;
      }

      if (callEmbed) {
        await callEmbed.hangup().catch(() => undefined);
        await new Promise((resolve) => {
          setTimeout(resolve, 300);
        });
      }
      startCall(roomId, callPref);
    },
    [ct, navigate, startCall, callEmbed, callPref, autoDiscoveryInfo]
  );
};
