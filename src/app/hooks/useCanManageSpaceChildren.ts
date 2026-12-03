import { useEffect, useState } from 'react';
import { useClient } from './useClient';
import { getPowerLevels } from './usePowerLevels';
import { useRoomCreators } from './useRoomCreators';
import { getRoomPermissionsAPI } from './useRoomPermissions';
import { StateEvent, StateEventType } from '../../types/matrix/room';
import { getJoinRoomStateId } from '../../client/storage/collections';

/**
 * Caramel: whether the current user may add channels/categories to a space
 * (i.e. send `m.space.child` state events in it).
 *
 * Reads the power levels once per space instead of subscribing to them: this
 * hook is used in virtualized sidebar rows whose props change while mounted,
 * and swapping observable subscriptions there raced with storage writes
 * ("Cannot operate on a disposed ObservableValue").
 */
export const useCanManageSpaceChildren = (spaceId: string): boolean => {
  const ct = useClient();
  const creators = useRoomCreators(spaceId);
  const [canManage, setCanManage] = useState(false);

  useEffect(() => {
    let alive = true;
    ct.storage.joinRoomState.read
      .get(getJoinRoomStateId(spaceId, StateEventType.RoomPowerLevels, ''))
      .then((powerLevelsObj) => {
        if (!alive) return;
        const permissions = getRoomPermissionsAPI(creators, getPowerLevels(powerLevelsObj));
        setCanManage(permissions.stateEvent(StateEvent.SpaceChild, ct.session.userId));
      })
      .catch(() => {
        if (alive) setCanManage(false);
      });
    return () => {
      alive = false;
    };
  }, [ct, spaceId, creators]);

  return canManage;
};
