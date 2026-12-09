/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { MouseEventHandler, forwardRef, useMemo, useRef, useState } from 'react';
import { useMatch, useNavigate } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Icon,
  IconButton,
  Icons,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Text,
  config,
  toRem,
} from 'folds';
import { useVirtualizer } from '@tanstack/react-virtual';
import { useAtom, useAtomValue } from 'jotai';
import FocusTrap from 'focus-trap-react';
import { activityTsScope, factoryRoomIdByActivity, factoryRoomIdByAtoZ } from '../../../utils/sort';
import {
  NavButton,
  NavCategory,
  NavCategoryHeader,
  NavEmptyCenter,
  NavEmptyLayout,
  NavItem,
  NavItemContent,
  NavLink,
} from '../../../components/nav';
import {
  encodeSearchParamValueArray,
  getExplorePath,
  getHomeCreatePath,
  getHomePath,
  getHomeRoomPath,
  getHomeSearchPath,
  getSpacePath,
  withSearchParam,
} from '../../pathUtils';
import { useOrphanSpaces } from '../../../state/hooks/roomList';
import { roomToParentsAtom } from '../../../state/room/roomToParents';
import { allRoomsAtom } from '../../../state/room-list/roomList';
import { RoomAvatar } from '../../../components/room-avatar';
import { nameInitials } from '../../../utils/common';
import { mxcToHttp } from '../../../../client/mxcToHttp';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { useSelectedRoom } from '../../../hooks/router/useSelectedRoom';
import {
  useHomeCreateSelected,
  useHomeSearchSelected,
} from '../../../hooks/router/useHomeSelected';
import { useHomeRooms } from './useHomeRooms';
import { VirtualTile } from '../../../components/virtualizer';
import { RoomNavCategoryButton, RoomNavItem, ThreadNavItems } from '../../../features/room-nav';
import { makeNavCategoryId } from '../../../state/closedNavCategories';
import { useCategoryHandler } from '../../../hooks/useCategoryHandler';
import { useNavToActivePathMapper } from '../../../hooks/useNavToActivePathMapper';
import { PageNav, PageNavHeader, PageNavContent } from '../../../components/page';
import { useClosedNavCategoriesAtom } from '../../../state/hooks/closedNavCategories';
import { stopPropagation } from '../../../utils/keyboard';
import { useSetting } from '../../../state/hooks/settings';
import {
  getRoomNotificationMode,
  useRoomsNotificationPreferencesContext,
} from '../../../hooks/useRoomsNotificationPreferences';
import { UseStateProvider } from '../../../components/UseStateProvider';
import { JoinAddressPrompt } from '../../../components/join-address-prompt';
import { _RoomSearchParams } from '../../paths';
import { useClient } from '../../../hooks/useClient';
import { useGetRoomName } from '../../../hooks/storage/useGetRoomName';
import { useRoomHeroes } from '../../../hooks/storage/useRoomHeros';
import { useObservableValue } from '../../../hooks/useObservableValue';
import {
  getRoomTotalNotifications,
  useRoomsNotifications,
  useRoomsTotalNotifications,
} from '../../../state/hooks/roomNotifications';
import { roomToNotificationsAtom } from '../../../state/room/roomToNotifications';
import { useGetRoomAvatar } from '../../../hooks/storage/useGetRoomAvatar';
import { unreadRoomsAtom } from '../../../state/room/roomToUnread';
import { useRoomsUnread } from '../../../state/hooks/unread';
import { useRoomsLatestEvent } from '../../../hooks/useRoomsLatestEvent';
import { useMarkMultipleRoomsAsRead } from '../../../hooks/useMarkAsRead';
import { UserPanel } from '../../../features/user-panel';
import { ScreenSize, useScreenSizeContext } from '../../../hooks/useScreenSize';
import { t } from '../../../i18n';

type HomeMenuProps = {
  requestClose: () => void;
};
const HomeMenu = forwardRef<HTMLDivElement, HomeMenuProps>(({ requestClose }, ref) => {
  const orphanRooms = useHomeRooms();

  const roomToNotifications = useRoomsNotifications(orphanRooms, roomToNotificationsAtom);
  const notifications = useRoomsTotalNotifications(roomToNotifications);
  const unreadRooms = useRoomsUnread(orphanRooms, unreadRoomsAtom);

  const unreadOrNotification = (notifications && notifications.count > 0) || unreadRooms.size > 0;

  const markAsRead = useMarkMultipleRoomsAsRead(orphanRooms, roomToNotifications, unreadRooms);

  const handleMarkAsRead = () => {
    markAsRead();
    requestClose();
  };

  return (
    <Menu ref={ref} style={{ maxWidth: toRem(160), width: '100vw' }}>
      <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
        <MenuItem
          onClick={unreadOrNotification ? handleMarkAsRead : undefined}
          size="300"
          after={<Icon size="100" src={Icons.CheckTwice} />}
          radii="300"
          aria-disabled={!unreadOrNotification}
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Mark as Read')}
          </Text>
        </MenuItem>
      </Box>
    </Menu>
  );
});

function HomeHeader() {
  const [menuAnchor, setMenuAnchor] = useState<RectCords>();

  const handleOpenMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    const cords = evt.currentTarget.getBoundingClientRect();
    setMenuAnchor((currentState) => {
      if (currentState) return undefined;
      return cords;
    });
  };

  return (
    <>
      <PageNavHeader>
        <Box alignItems="Center" grow="Yes" gap="300">
          <Box grow="Yes">
            <Text size="H4" truncate>
              {t('Home')}
            </Text>
          </Box>
          <Box>
            <IconButton aria-pressed={!!menuAnchor} variant="Background" onClick={handleOpenMenu}>
              <Icon src={Icons.VerticalDots} size="200" />
            </IconButton>
          </Box>
        </Box>
      </PageNavHeader>
      <PopOut
        anchor={menuAnchor}
        position="Bottom"
        align="End"
        offset={6}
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
            <HomeMenu requestClose={() => setMenuAnchor(undefined)} />
          </FocusTrap>
        }
      />
    </>
  );
}

/**
 * Caramel: with every channel living in a server, the home list used to say
 * "No rooms". Show the user's servers instead, as a quick way in.
 */
function HomeServers({ spaceIds }: { spaceIds: string[] }) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const getRoomHeroes = useRoomHeroes();
  const getRoomName = useGetRoomName(getRoomHeroes);
  const getRoomAvatar = useGetRoomAvatar(getRoomHeroes);

  return (
    <Box grow="Yes" direction="Column" gap="100" style={{ padding: `0 ${config.space.S200}` }}>
      <Box style={{ padding: `${config.space.S200} ${config.space.S200} ${config.space.S100}` }}>
        <Text size="L400" priority="300">
          {t('Your servers')}
        </Text>
      </Box>
      {spaceIds.map((spaceId) => {
        const name = getRoomName(spaceId) ?? spaceId;
        const avatar = getRoomAvatar(spaceId);
        return (
          <NavItem key={spaceId} variant="Background" radii="400">
            <NavLink to={getSpacePath(ct.roomToAlias.read.get(spaceId) ?? spaceId)}>
              <NavItemContent>
                <Box as="span" grow="Yes" alignItems="Center" gap="300">
                  <Avatar size="300" radii="400">
                    <RoomAvatar
                      roomId={spaceId}
                      src={
                        avatar &&
                        mxcToHttp(ct.session.baseUrl, avatar, useAuthentication).thumbnail({
                          width: 96,
                          height: 96,
                        })
                      }
                      alt={name}
                      renderFallback={() => <Text size="H6">{nameInitials(name, 2)}</Text>}
                    />
                  </Avatar>
                  <Box as="span" grow="Yes">
                    <Text as="span" size="Inherit" truncate>
                      {name}
                    </Text>
                  </Box>
                </Box>
              </NavItemContent>
            </NavLink>
          </NavItem>
        );
      })}
    </Box>
  );
}

function HomeEmpty() {
  const navigate = useNavigate();

  return (
    <NavEmptyCenter>
      <NavEmptyLayout
        icon={<Icon size="600" src={Icons.Hash} />}
        title={
          <Text size="H5" align="Center">
            {t('No Rooms')}
          </Text>
        }
        content={
          <Text size="T300" align="Center">
            {t('You do not have any rooms yet.')}
          </Text>
        }
        options={
          <>
            <Button onClick={() => navigate(getHomeCreatePath())} variant="Secondary" size="300">
              <Text size="B300" truncate>
                {t('Create Room')}
              </Text>
            </Button>
            <Button
              onClick={() => navigate(getExplorePath())}
              variant="Secondary"
              fill="Soft"
              size="300"
            >
              <Text size="B300" truncate>
                {t('Explore Community Rooms')}
              </Text>
            </Button>
          </>
        }
      />
    </NavEmptyCenter>
  );
}

const DEFAULT_CATEGORY_ID = makeNavCategoryId('home', 'room');
export function Home() {
  const ct = useClient();
  useNavToActivePathMapper('home');
  const scrollRef = useRef<HTMLDivElement>(null);
  const rooms = useHomeRooms();
  const orphanSpaces = useOrphanSpaces(ct, allRoomsAtom, useAtomValue(roomToParentsAtom));
  const [sortByActivity] = useSetting('roomListByActivity');
  const [showAvatar] = useSetting('roomListShowAvatar');

  const getRoomHeroes = useRoomHeroes();
  const getRoomName = useGetRoomName(getRoomHeroes);
  const getRoomAvatar = useGetRoomAvatar(getRoomHeroes);

  const roomToJoinRule = useObservableValue(ct.roomToJoinRule);
  const roomToNotifications = useRoomsNotifications(rooms, roomToNotificationsAtom);
  const unreadRooms = useRoomsUnread(rooms, unreadRoomsAtom);
  const roomToLatestEvent = useRoomsLatestEvent(rooms);
  const roomToTimeline = useObservableValue(ct.roomToTimeline);

  const notificationPreferences = useRoomsNotificationPreferencesContext();
  const navigate = useNavigate();

  const selectedRoomId = useSelectedRoom();
  const createRoomSelected = useHomeCreateSelected();
  const searchSelected = useHomeSearchSelected();
  const overviewSelected = !!useMatch({ path: getHomePath(), end: true });
  const mobile = useScreenSizeContext() === ScreenSize.Mobile;
  const noRoomToDisplay = rooms.length === 0;

  const overviewItem = mobile ? null : (
    <NavItem variant="Background" radii="400" aria-selected={overviewSelected}>
      <NavLink to={getHomePath()}>
        <NavItemContent>
          <Box as="span" grow="Yes" alignItems="Center" gap="200">
            <Avatar size="200" radii="400">
              <Icon src={Icons.Category} size="100" filled={overviewSelected} />
            </Avatar>
            <Box as="span" grow="Yes">
              <Text as="span" size="Inherit" truncate>
                {t('Overview')}
              </Text>
            </Box>
          </Box>
        </NavItemContent>
      </NavLink>
    </NavItem>
  );
  const [closedCategories, setClosedCategories] = useAtom(useClosedNavCategoriesAtom());

  const sortedRooms = useMemo(() => {
    if (closedCategories.has(DEFAULT_CATEGORY_ID)) {
      return Array.from(rooms)
        .filter((roomId) => {
          if (roomId === selectedRoomId) return true;
          const notification = roomToNotifications.get(roomId);
          const total = getRoomTotalNotifications(notification);
          return total.count > 0 || unreadRooms.has(roomId);
        })
        .sort(factoryRoomIdByActivity(activityTsScope(ct, roomToLatestEvent)));
    }
    if (sortByActivity) {
      return Array.from(rooms).sort(
        factoryRoomIdByActivity(activityTsScope(ct, roomToLatestEvent))
      );
    }
    return Array.from(rooms).sort(factoryRoomIdByAtoZ(getRoomName));
  }, [
    ct,
    getRoomName,
    rooms,
    closedCategories,
    roomToNotifications,
    unreadRooms,
    roomToLatestEvent,
    selectedRoomId,
    sortByActivity,
  ]);

  const virtualizer = useVirtualizer({
    count: sortedRooms.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 38,
    overscan: 10,
  });

  const handleCategoryClick = useCategoryHandler(setClosedCategories, (categoryId) =>
    closedCategories.has(categoryId)
  );

  return (
    <PageNav>
      <HomeHeader />
      {noRoomToDisplay ? (
        <>
          {overviewItem && (
            <Box direction="Column" style={{ padding: config.space.S200 }}>
              <NavCategory>{overviewItem}</NavCategory>
            </Box>
          )}
          {orphanSpaces.length > 0 ? <HomeServers spaceIds={orphanSpaces} /> : <HomeEmpty />}
        </>
      ) : (
        <PageNavContent scrollRef={scrollRef}>
          <Box direction="Column" gap="300">
            <NavCategory>
              {overviewItem}
              <NavItem variant="Background" radii="400" aria-selected={createRoomSelected}>
                <NavButton onClick={() => navigate(getHomeCreatePath())}>
                  <NavItemContent>
                    <Box as="span" grow="Yes" alignItems="Center" gap="200">
                      <Avatar size="200" radii="400">
                        <Icon src={Icons.Plus} size="100" />
                      </Avatar>
                      <Box as="span" grow="Yes">
                        <Text as="span" size="Inherit" truncate>
                          {t('Create Room')}
                        </Text>
                      </Box>
                    </Box>
                  </NavItemContent>
                </NavButton>
              </NavItem>
              <UseStateProvider initial={false}>
                {(open, setOpen) => (
                  <>
                    <NavItem variant="Background" radii="400">
                      <NavButton onClick={() => setOpen(true)}>
                        <NavItemContent>
                          <Box as="span" grow="Yes" alignItems="Center" gap="200">
                            <Avatar size="200" radii="400">
                              <Icon src={Icons.Link} size="100" />
                            </Avatar>
                            <Box as="span" grow="Yes">
                              <Text as="span" size="Inherit" truncate>
                                {t('Join with Address')}
                              </Text>
                            </Box>
                          </Box>
                        </NavItemContent>
                      </NavButton>
                    </NavItem>
                    {open && (
                      <JoinAddressPrompt
                        onCancel={() => setOpen(false)}
                        onOpen={(roomIdOrAlias, viaServers, eventId) => {
                          setOpen(false);
                          const path = getHomeRoomPath(roomIdOrAlias, eventId);
                          navigate(
                            viaServers
                              ? withSearchParam<_RoomSearchParams>(path, {
                                  viaServers: encodeSearchParamValueArray(viaServers),
                                })
                              : path
                          );
                        }}
                      />
                    )}
                  </>
                )}
              </UseStateProvider>
              <NavItem variant="Background" radii="400" aria-selected={searchSelected}>
                <NavLink to={getHomeSearchPath()}>
                  <NavItemContent>
                    <Box as="span" grow="Yes" alignItems="Center" gap="200">
                      <Avatar size="200" radii="400">
                        <Icon src={Icons.Search} size="100" filled={searchSelected} />
                      </Avatar>
                      <Box as="span" grow="Yes">
                        <Text as="span" size="Inherit" truncate>
                          {t('Message Search')}
                        </Text>
                      </Box>
                    </Box>
                  </NavItemContent>
                </NavLink>
              </NavItem>
            </NavCategory>
            <NavCategory>
              <NavCategoryHeader>
                <RoomNavCategoryButton
                  closed={closedCategories.has(DEFAULT_CATEGORY_ID)}
                  data-category-id={DEFAULT_CATEGORY_ID}
                  onClick={handleCategoryClick}
                >
                  {t('Rooms')}
                </RoomNavCategoryButton>
              </NavCategoryHeader>
              <div
                style={{
                  position: 'relative',
                  height: virtualizer.getTotalSize(),
                }}
              >
                {virtualizer.getVirtualItems().map((vItem) => {
                  const roomId = sortedRooms[vItem.index];
                  const selected = selectedRoomId === roomId;
                  const n = roomToNotifications.get(roomId);
                  const notifications = n && getRoomTotalNotifications(n, true);
                  const threadNotifications = n?.threads;
                  const timeline = roomToTimeline.get(roomId);

                  return (
                    <VirtualTile
                      virtualItem={vItem}
                      key={vItem.index}
                      ref={virtualizer.measureElement}
                    >
                      <RoomNavItem
                        key={roomId}
                        roomId={roomId}
                        roomName={getRoomName(roomId) ?? 'Unknown'}
                        avatarUrl={getRoomAvatar(roomId)}
                        showAvatar={showAvatar}
                        selected={selected}
                        joinRule={roomToJoinRule.get(roomId)}
                        linkPath={getHomeRoomPath(ct.roomToAlias.read.get(roomId) ?? roomId)}
                        notificationMode={getRoomNotificationMode(notificationPreferences, roomId)}
                        notifications={notifications}
                        unread={unreadRooms.has(roomId)}
                      />
                      {timeline && threadNotifications && threadNotifications.size > 0 && (
                        <ThreadNavItems
                          linkPath={getHomeRoomPath(ct.roomToAlias.read.get(roomId) ?? roomId)}
                          roomSelected={selectedRoomId === roomId}
                          timeline={timeline}
                          threadNotifications={threadNotifications}
                        />
                      )}
                    </VirtualTile>
                  );
                })}
              </div>
            </NavCategory>
          </Box>
        </PageNavContent>
      )}
      <UserPanel />
    </PageNav>
  );
}
