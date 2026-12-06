import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useClient } from '../../hooks/useClient';
import { DIRECT_ROOM_PATH, HOME_ROOM_PATH, SPACE_ROOM_PATH } from '../paths';
import { getDirectRoomPath, getHomePath, getHomeRoomPath, getSpaceRoomPath } from '../pathUtils';
import { readStoredSettings, resolveStartPage } from '../../state/settings';

/**
 * Caramel: remember the last opened channel or DM, so the app (and especially
 * the phone, where the start screen is otherwise an empty "Home") reopens
 * where you left off.
 */
const LAST_ROOM_KEY_PREFIX = 'caramel_last_room_';
const NOT_A_SPACE = new Set(['home', 'direct', 'explore', 'inbox', 'create', 'login', 'register']);
const NOT_A_ROOM = new Set(['lobby', 'search', 'create', 'join']);

export const getLastRoomPath = (userId: string): string | undefined => {
  try {
    return localStorage.getItem(LAST_ROOM_KEY_PREFIX + userId) ?? undefined;
  } catch {
    return undefined;
  }
};

/**
 * Caramel: where the app opens on start, following the "Start page" setting
 * (last opened channel, home overview, or a fixed channel in a server).
 */
export const getStartPath = (userId: string): string => {
  const settings = readStoredSettings(userId);
  const startPage = resolveStartPage(settings);
  const { startRoom } = settings;
  if (startPage === 'room' && startRoom?.roomId) {
    return startRoom.spaceId
      ? getSpaceRoomPath(startRoom.spaceId, startRoom.roomId)
      : getHomeRoomPath(startRoom.roomId);
  }
  if (startPage === 'last') return getLastRoomPath(userId) ?? getHomePath();
  return getHomePath();
};

const setLastRoomPath = (userId: string, path: string) => {
  try {
    localStorage.setItem(LAST_ROOM_KEY_PREFIX + userId, path);
  } catch {
    // ignore: nice to have only
  }
};

export const toRememberedRoomPath = (pathname: string): string | undefined => {
  const home = matchPath(HOME_ROOM_PATH, pathname);
  if (home?.params.roomIdOrAlias) {
    if (NOT_A_ROOM.has(home.params.roomIdOrAlias)) return undefined;
    return getHomeRoomPath(home.params.roomIdOrAlias);
  }
  const direct = matchPath(DIRECT_ROOM_PATH, pathname);
  if (direct?.params.roomIdOrAlias) {
    if (NOT_A_ROOM.has(direct.params.roomIdOrAlias)) return undefined;
    return getDirectRoomPath(direct.params.roomIdOrAlias);
  }
  const space = matchPath(SPACE_ROOM_PATH, pathname);
  const spaceIdOrAlias = space?.params.spaceIdOrAlias;
  const roomIdOrAlias = space?.params.roomIdOrAlias;
  if (spaceIdOrAlias && roomIdOrAlias) {
    if (NOT_A_SPACE.has(spaceIdOrAlias) || NOT_A_ROOM.has(roomIdOrAlias)) return undefined;
    return getSpaceRoomPath(spaceIdOrAlias, roomIdOrAlias);
  }
  return undefined;
};

export function LastRoomTracker() {
  const ct = useClient();
  const { pathname } = useLocation();
  const { userId } = ct.session;

  useEffect(() => {
    const path = toRememberedRoomPath(pathname);
    if (path) setLastRoomPath(userId, path);
  }, [pathname, userId]);

  return null;
}
