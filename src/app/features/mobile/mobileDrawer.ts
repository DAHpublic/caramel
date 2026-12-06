import { useCallback, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { useIsNavListRoute } from '../../pages/MobileFriendly';
import { toRememberedRoomPath } from '../../pages/client/LastRoomTracker';

/**
 * Caramel: on phones the sidebar (server rail + channel list) and the open
 * channel are two screens. Like in Discord, the sidebar can be "closed" again
 * to get back to the channel you came from: by tapping the active server (or
 * Home / DMs) once more, or by swiping left.
 *
 * For that we remember the last opened channel per section. A section is the
 * first path segment: 'home', 'direct' or the server (id or alias, the same
 * form the server list and the channel paths use).
 */
const lastRoomBySection = new Map<string, string>();

const sectionOf = (pathname: string): string | undefined =>
  pathname.split('/').find((part) => part.length > 0);

/** Remembers the opened channel per section; render once in the client layout. */
export function DrawerRoomTracker() {
  const { pathname, search, hash } = useLocation();
  useEffect(() => {
    if (!toRememberedRoomPath(pathname)) return;
    const section = sectionOf(pathname);
    if (section) lastRoomBySection.set(section, `${pathname}${search}${hash}`);
  }, [pathname, search, hash]);
  return null;
}

/** The channel to go back to from the sidebar shown at `pathname`. */
export const getDrawerReturnPath = (pathname: string): string | undefined => {
  const section = sectionOf(pathname);
  return section ? lastRoomBySection.get(section) : undefined;
};

/**
 * Returns a function that closes the phone sidebar by going back to the last
 * channel of the section that is shown. It returns false (and does nothing)
 * when there is nothing to go back to, or when not on a phone sidebar.
 */
export const useCloseMobileDrawer = (): (() => boolean) => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const screenSize = useScreenSizeContext();
  const navListRoute = useIsNavListRoute();
  const active = screenSize === ScreenSize.Mobile && navListRoute;

  return useCallback(() => {
    if (!active) return false;
    const path = getDrawerReturnPath(pathname);
    if (!path) return false;
    navigate(path);
    return true;
  }, [active, navigate, pathname]);
};
