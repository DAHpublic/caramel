import { useEffect, useState } from 'react';
import { useClient } from './useClient';
import { getPowerLevels, readPowerLevel } from './usePowerLevels';
import { useRoomCreators } from './useRoomCreators';
import { StateEventType } from '../../types/matrix/room';
import { getJoinRoomStateId } from '../../client/storage/collections';
import { ADMIN_POWER_LEVEL } from '../utils/deleteRoom';

/**
 * Caramel: whether the current user is admin (creator or power level 100) of
 * a joined room or space. Used to offer "Delete" only to admins.
 *
 * Reads the power levels once per room, like useCanManageSpaceChildren.
 */
export const useIsRoomAdmin = (roomId: string | undefined): boolean => {
  const ct = useClient();
  const creators = useRoomCreators(roomId ?? '');
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!roomId) {
      setIsAdmin(false);
      return undefined;
    }
    const { userId } = ct.session;
    if (creators?.has(userId)) {
      setIsAdmin(true);
      return undefined;
    }
    let alive = true;
    ct.storage.joinRoomState.read
      .get(getJoinRoomStateId(roomId, StateEventType.RoomPowerLevels, ''))
      .then((powerLevelsObj) => {
        if (!alive) return;
        const powerLevels = getPowerLevels(powerLevelsObj);
        setIsAdmin(readPowerLevel.user(powerLevels, userId) >= ADMIN_POWER_LEVEL);
      })
      .catch(() => {
        if (alive) setIsAdmin(false);
      });
    return () => {
      alive = false;
    };
  }, [ct, roomId, creators]);

  return isAdmin;
};
