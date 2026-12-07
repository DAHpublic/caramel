/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, {
  MouseEventHandler,
  forwardRef,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { useAtom, useAtomValue } from 'jotai';
import {
  Box,
  Button,
  Icon,
  Icons,
  Line,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Spinner,
  Text,
  color,
  config,
  toRem,
} from 'folds';
import { useVirtualizer } from '@tanstack/react-virtual';
import FocusTrap from 'focus-trap-react';
import { postJoin, PostJoinOK } from 'neurone/lib/api/matrix/client/v3/join';
import { parseMatrixResp, printMatrixError } from 'neurone/lib/matrix-request';
import { mDirectAtom } from '../../../state/mDirectList';
import { NavCategory } from '../../../components/nav';
import { getSpaceLobbyPath, getSpaceRoomPath, getSpaceSearchPath } from '../../pathUtils';
import { getMxIdServer } from '../../../utils/matrix';
import { useSelectedRoom } from '../../../hooks/router/useSelectedRoom';
import { useSpace } from '../../../hooks/useSpace';
import { VirtualTile } from '../../../components/virtualizer';
import { RoomNavItem, ThreadNavItems } from '../../../features/room-nav';
import { makeNavCategoryId } from '../../../state/closedNavCategories';
import { useCategoryHandler } from '../../../hooks/useCategoryHandler';
import { useNavToActivePathMapper } from '../../../hooks/useNavToActivePathMapper';
import { useJoinedHierarchyItems, useSpaceJoinedHierarchy } from '../../../hooks/useSpaceHierarchy';
import { allRoomsAtom } from '../../../state/room-list/roomList';
import { PageNav, PageNavContent, PageNavHeader } from '../../../components/page';
import { usePowerLevels, usePowerLevelsState } from '../../../hooks/usePowerLevels';
import { useRecursiveChildScopeFactory, useSpaceChildren } from '../../../state/hooks/roomList';
import { roomToParentsAtom } from '../../../state/room/roomToParents';
import { UseStateProvider } from '../../../components/UseStateProvider';
import { LeaveSpacePrompt } from '../../../components/leave-space-prompt';
import { useOpenDeleteRoomPrompt } from '../../../components/delete-room-prompt';
import { useIsRoomAdmin } from '../../../hooks/useIsRoomAdmin';
import { copyToClipboard } from '../../../utils/dom';
import { useClosedNavCategoriesAtom } from '../../../state/hooks/closedNavCategories';
import { StateEventType } from '../../../../types/matrix/room';
import { stopPropagation } from '../../../utils/keyboard';
import { getMatrixToRoom } from '../../../plugins/matrix-to';
import { getViaServers } from '../../../plugins/via-servers';
import { useSetting } from '../../../state/hooks/settings';
import {
  getRoomNotificationMode,
  useRoomsNotificationPreferencesContext,
} from '../../../hooks/useRoomsNotificationPreferences';
import { useOpenSpaceSettings } from '../../../state/hooks/spaceSettings';
import { useRoomNavigate } from '../../../hooks/useRoomNavigate';
import { useRoomCreators } from '../../../hooks/useRoomCreators';
import { useRoomPermissions } from '../../../hooks/useRoomPermissions';
import { ContainerColor } from '../../../styles/ContainerColor.css';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { BreakWord } from '../../../styles/Text.css';
import { InviteUserPrompt } from '../../../components/invite-user-prompt';
import { useObservableValue } from '../../../hooks/useObservableValue';
import { useClient } from '../../../hooks/useClient';
import { useRoomHeroes } from '../../../hooks/storage/useRoomHeros';
import { useGetRoomName } from '../../../hooks/storage/useGetRoomName';
import { useGetRoomAvatar } from '../../../hooks/storage/useGetRoomAvatar';
import { roomToNotificationsAtom } from '../../../state/room/roomToNotifications';
import {
  getRoomTotalNotifications,
  useRoomsNotifications,
  useRoomsTotalNotifications,
} from '../../../state/hooks/roomNotifications';
import { getJoinRoomStateId } from '../../../../client/storage/collections';
import { useAllJoinedRoomsSet } from '../../../hooks/useAllJoinedRoomsSet';
import { unreadRoomsAtom } from '../../../state/room/roomToUnread';
import { useRoomsUnread } from '../../../state/hooks/unread';
import { RoomAccessIndicator } from '../../../components/RoomAccessIndicator';
import { useMarkMultipleRoomsAsRead } from '../../../hooks/useMarkAsRead';
import { UserPanel } from '../../../features/user-panel';
import { FirstStepsCard } from '../../../features/onboarding/FirstStepsCard';
import { SpaceCategoryHeader } from './SpaceCategoryHeader';
import { UnjoinedChannelItem } from './UnjoinedChannelItem';
import { SidebarDnDItem, SidebarDnDProvider } from './SidebarDnD';
import { ScreenSize, useScreenSizeContext } from '../../../hooks/useScreenSize';
import {
  useAutoJoinServerCategories,
  useHierarchyWithUnjoined,
  useServerDirectory,
} from '../../../hooks/useServerDirectory';
import { useOpenCreateRoomModal } from '../../../state/hooks/createRoomModal';
import { useOpenCreateSpaceModal } from '../../../state/hooks/createSpaceModal';
import { CreateRoomType } from '../../../components/create-room/types';
import { t } from '../../../i18n';

type SpaceMenuProps = {
  requestClose: () => void;
};
const SpaceMenu = forwardRef<HTMLDivElement, SpaceMenuProps>(({ requestClose }, ref) => {
  const ct = useClient();
  const { userId } = ct.session;
  const spaceId = useSpace();

  const roomToParents = useAtomValue(roomToParentsAtom);
  const powerLevelsStateResult = usePowerLevelsState(spaceId);
  const powerLevels = usePowerLevels(powerLevelsStateResult.value);
  const creators = useRoomCreators(spaceId);

  const permissions = useRoomPermissions(creators, powerLevels);
  const canInvite = permissions.action('invite', userId);
  const canManageChildren = permissions.stateEvent(StateEventType.SpaceChild, userId);
  const openSpaceSettings = useOpenSpaceSettings();
  const openCreateRoomModal = useOpenCreateRoomModal();
  const openCreateSpaceModal = useOpenCreateSpaceModal();

  const [invitePrompt, setInvitePrompt] = useState(false);
  // Caramel: only server admins may delete the whole server.
  const isAdmin = useIsRoomAdmin(spaceId);
  const openDeleteRoomPrompt = useOpenDeleteRoomPrompt();

  const allChild = useSpaceChildren(
    allRoomsAtom,
    spaceId,
    useRecursiveChildScopeFactory(ct, roomToParents)
  );
  const roomToNotifications = useRoomsNotifications(allChild, roomToNotificationsAtom);
  const notifications = useRoomsTotalNotifications(roomToNotifications);
  const unreadRooms = useRoomsUnread(allChild, unreadRoomsAtom);

  const unreadOrNotification = (notifications && notifications.count > 0) || unreadRooms.size > 0;

  const markAsRead = useMarkMultipleRoomsAsRead(allChild, roomToNotifications, unreadRooms);

  const handleMarkAsRead = () => {
    markAsRead();
    requestClose();
  };

  const handleCopyLink = () => {
    const alias = ct.roomToAlias.read.get(spaceId);
    const viaServers = alias ? undefined : getViaServers(creators, powerLevels);
    copyToClipboard(getMatrixToRoom(alias ?? spaceId, viaServers));
    requestClose();
  };

  const handleInvite = () => {
    setInvitePrompt(true);
  };

  const handleCreateChannel = () => {
    openCreateRoomModal(spaceId, CreateRoomType.TextRoom);
    requestClose();
  };

  const handleCreateCategory = () => {
    openCreateSpaceModal(spaceId);
    requestClose();
  };

  const handleRoomSettings = () => {
    openSpaceSettings(spaceId);
    requestClose();
  };

  // Caramel: overview (lobby) and search moved from the channel list into this
  // menu, so the channels are the first thing in the sidebar, like Discord.
  const navigate = useNavigate();
  const spaceIdOrAlias = ct.roomToAlias.read.get(spaceId) ?? spaceId;
  const handleOpenLobby = () => {
    navigate(getSpaceLobbyPath(spaceIdOrAlias));
    requestClose();
  };
  const handleOpenSearch = () => {
    navigate(getSpaceSearchPath(spaceIdOrAlias));
    requestClose();
  };

  return (
    <Menu ref={ref} style={{ maxWidth: toRem(200), width: '100vw' }}>
      <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
        {invitePrompt && (
          <InviteUserPrompt
            roomId={spaceId}
            requestClose={() => {
              setInvitePrompt(false);
              requestClose();
            }}
          />
        )}
        <MenuItem
          onClick={unreadOrNotification ? handleMarkAsRead : undefined}
          size="300"
          after={<Icon size="100" src={Icons.CheckTwice} />}
          radii="300"
          disabled={!unreadOrNotification}
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Mark as Read')}
          </Text>
        </MenuItem>
      </Box>
      <Line variant="Surface" size="300" />
      <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
        <MenuItem
          onClick={handleInvite}
          variant="Primary"
          fill="None"
          size="300"
          after={<Icon size="100" src={Icons.UserPlus} />}
          radii="300"
          aria-pressed={invitePrompt}
          disabled={!canInvite}
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Invite')}
          </Text>
        </MenuItem>
        {canManageChildren && (
          <>
            <MenuItem
              onClick={handleCreateChannel}
              size="300"
              after={<Icon size="100" src={Icons.Plus} />}
              radii="300"
            >
              <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                {t('Create Channel')}
              </Text>
            </MenuItem>
            <MenuItem
              onClick={handleCreateCategory}
              size="300"
              after={<Icon size="100" src={Icons.Category} />}
              radii="300"
            >
              <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                {t('Create Category')}
              </Text>
            </MenuItem>
          </>
        )}
        <MenuItem
          onClick={handleOpenSearch}
          size="300"
          after={<Icon size="100" src={Icons.Search} />}
          radii="300"
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Search Messages')}
          </Text>
        </MenuItem>
        <MenuItem
          onClick={handleOpenLobby}
          size="300"
          after={<Icon size="100" src={Icons.Flag} />}
          radii="300"
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Server Overview')}
          </Text>
        </MenuItem>
        <MenuItem
          onClick={handleCopyLink}
          size="300"
          after={<Icon size="100" src={Icons.Link} />}
          radii="300"
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Copy Link')}
          </Text>
        </MenuItem>
        <MenuItem
          onClick={handleRoomSettings}
          size="300"
          after={<Icon size="100" src={Icons.Setting} />}
          radii="300"
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Server Settings')}
          </Text>
        </MenuItem>
      </Box>
      <Line variant="Surface" size="300" />
      <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
        <UseStateProvider initial={false}>
          {(promptLeave, setPromptLeave) => (
            <>
              <MenuItem
                onClick={() => setPromptLeave(true)}
                variant="Critical"
                fill="None"
                size="300"
                after={<Icon size="100" src={Icons.ArrowGoLeft} />}
                radii="300"
                aria-pressed={promptLeave}
              >
                <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                  {t('Leave Server')}
                </Text>
              </MenuItem>
              {promptLeave && (
                <LeaveSpacePrompt
                  roomId={spaceId}
                  onDone={requestClose}
                  onCancel={() => setPromptLeave(false)}
                />
              )}
            </>
          )}
        </UseStateProvider>
        {isAdmin && (
          <MenuItem
            onClick={() => {
              openDeleteRoomPrompt(spaceId, 'server');
              requestClose();
            }}
            variant="Critical"
            fill="None"
            size="300"
            after={<Icon size="100" src={Icons.Delete} />}
            radii="300"
          >
            <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
              {t('Delete Server')}
            </Text>
          </MenuItem>
        )}
      </Box>
    </Menu>
  );
});

type SpaceHeaderProps = {
  spaceName: string;
};
function SpaceHeader({ spaceName }: SpaceHeaderProps) {
  const spaceId = useSpace();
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
      {/* Caramel: the whole server header opens the server menu, like Discord. */}
      <PageNavHeader
        as="button"
        aria-pressed={!!menuAnchor}
        aria-haspopup="menu"
        onClick={handleOpenMenu}
      >
        <Box alignItems="Center" grow="Yes" gap="300">
          <Box grow="Yes" alignItems="Center" gap="200">
            <Text size="H4" truncate>
              {spaceName}
            </Text>
            <RoomAccessIndicator roomId={spaceId} />
          </Box>
          <Box shrink="No" style={{ padding: `0 ${config.space.S200}` }}>
            <Icon src={menuAnchor ? Icons.Cross : Icons.ChevronBottom} size="200" />
          </Box>
        </Box>
      </PageNavHeader>
      {menuAnchor && (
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
              <SpaceMenu requestClose={() => setMenuAnchor(undefined)} />
            </FocusTrap>
          }
        />
      )}
    </>
  );
}

type SpaceTombstoneProps = { roomId: string; replacementRoomId: string };
export function SpaceTombstone({ roomId, replacementRoomId }: SpaceTombstoneProps) {
  const ct = useClient();
  const { navigateSpace } = useRoomNavigate();
  const allJoinedRooms = useAllJoinedRoomsSet();

  const [joinState, handleJoin] = useAsyncCallback<PostJoinOK, Error, []>(
    useCallback(async () => {
      const tombstoneEvent = await ct.storage.joinRoomState.read.get(
        getJoinRoomStateId(roomId, StateEventType.RoomTombstone, '')
      );
      const sender = tombstoneEvent?.event.sender;
      const senderServer = sender && getMxIdServer(sender);
      const via = senderServer ? [senderServer] : undefined;
      const response = await ct.requestAuthJSON(
        postJoin({
          pathParams: { roomIdOrAlias: replacementRoomId },
          searchParams: { via, server_name: via },
        })
      );

      const [err, result] = await parseMatrixResp<PostJoinOK>(response);
      if (err) {
        throw new Error(printMatrixError(err));
      }
      return result;
    }, [ct, roomId, replacementRoomId])
  );

  const handleOpen = () => {
    navigateSpace(replacementRoomId);
  };

  return (
    <Box
      style={{
        padding: config.space.S200,
        borderRadius: config.radii.R400,
        borderWidth: config.borderWidth.B300,
      }}
      className={ContainerColor({ variant: 'Surface' })}
      direction="Column"
      gap="300"
    >
      <Box direction="Column" grow="Yes" gap="100">
        <Text size="L400">{t('Space Upgraded')}</Text>
        <Text size="T200">{t('This space has been replaced and is no longer active.')}</Text>
        {joinState.status === AsyncStatus.Error && (
          <Text className={BreakWord} style={{ color: color.Critical.Main }} size="T200">
            {(joinState.error as any)?.message ?? t('Failed to join replacement space!')}
          </Text>
        )}
      </Box>
      <Box direction="Column" shrink="No">
        {allJoinedRooms.has(replacementRoomId) || joinState.status === AsyncStatus.Success ? (
          <Button onClick={handleOpen} size="300" variant="Success" fill="Solid" radii="300">
            <Text size="B300">{t('Open New Space')}</Text>
          </Button>
        ) : (
          <Button
            onClick={handleJoin}
            size="300"
            variant="Primary"
            fill="Solid"
            radii="300"
            before={
              joinState.status === AsyncStatus.Loading && (
                <Spinner size="100" variant="Primary" fill="Solid" />
              )
            }
            disabled={joinState.status === AsyncStatus.Loading}
          >
            <Text size="B300">{t('Join New Space')}</Text>
          </Button>
        )}
      </Box>
    </Box>
  );
}

export function Space() {
  const ct = useClient();
  const spaceId = useSpace();

  const [showAvatar] = useSetting('roomListShowAvatar');
  const [sortByActivity] = useSetting('roomListByActivity');
  const screenSize = useScreenSizeContext();
  // Caramel: drag & drop to reorder channels (desktop, manual sort order only)
  const dndEnabled = !sortByActivity && screenSize === ScreenSize.Desktop;

  useNavToActivePathMapper(spaceId);
  const spaceRooms = useObservableValue(ct.spaceRooms);
  const roomToAlias = useObservableValue(ct.roomToAlias);
  const roomToReplacement = useObservableValue(ct.roomToReplacement);
  const replacementRoomId = roomToReplacement.get(spaceId);

  const spaceIdOrAlias = roomToAlias.get(spaceId) ?? spaceId;
  const scrollRef = useRef<HTMLDivElement>(null);

  const mDirects = useAtomValue(mDirectAtom);
  const notificationPreferences = useRoomsNotificationPreferencesContext();

  const selectedRoomId = useSelectedRoom();

  const [closedCategories, setClosedCategories] = useAtom(useClosedNavCategoriesAtom());

  const joinedHierarchy = useSpaceJoinedHierarchy(spaceId);

  const rooms = useMemo(
    () => joinedHierarchy.flatMap((item) => item.childItems.map((c) => c.roomId)),
    [joinedHierarchy]
  );

  // Caramel: also list channels the user hasn't joined yet (click joins).
  const serverDirectory = useServerDirectory(spaceId);
  useAutoJoinServerCategories(spaceId, serverDirectory);
  const { hierarchy, unjoined } = useHierarchyWithUnjoined(
    spaceId,
    joinedHierarchy,
    serverDirectory
  );

  // open a channel joined from the sidebar once it has arrived via sync
  const navigate = useNavigate();
  const [roomToOpen, setRoomToOpen] = useState<string>();
  useEffect(() => {
    if (!roomToOpen || !rooms.includes(roomToOpen)) return undefined;
    const timer = setTimeout(() => {
      navigate(getSpaceRoomPath(spaceIdOrAlias, roomToOpen));
      setRoomToOpen(undefined);
    }, 300);
    return () => clearTimeout(timer);
  }, [roomToOpen, rooms, navigate, spaceIdOrAlias]);

  const getRoomHeroes = useRoomHeroes();
  const getRoomName = useGetRoomName(getRoomHeroes);
  const getRoomAvatar = useGetRoomAvatar(getRoomHeroes);

  const roomToJoinRule = useObservableValue(ct.roomToJoinRule);
  const roomToNotifications = useRoomsNotifications(rooms, roomToNotificationsAtom);
  const unreadRooms = useRoomsUnread(rooms, unreadRoomsAtom);

  const roomToTimeline = useObservableValue(ct.roomToTimeline);

  const hierarchyItems = useJoinedHierarchyItems(
    spaceId,
    hierarchy,
    rooms,
    roomToNotifications,
    unreadRooms,
    closedCategories,
    selectedRoomId
  );

  const virtualizer = useVirtualizer({
    count: hierarchyItems.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 0,
    overscan: 10,
  });

  const handleCategoryClick = useCategoryHandler(setClosedCategories, (categoryId) =>
    closedCategories.has(categoryId)
  );

  const getToLink = (roomId: string) =>
    getSpaceRoomPath(spaceIdOrAlias, roomToAlias.get(roomId) ?? roomId);

  return (
    <PageNav>
      <SpaceHeader spaceName={getRoomName(spaceId) ?? 'Unknown'} />
      <PageNavContent scrollRef={scrollRef}>
        <SidebarDnDProvider
          rootSpaceId={spaceId}
          hierarchy={hierarchy}
          enabled={dndEnabled}
          scrollRef={scrollRef}
        >
          <Box direction="Column" gap="300">
            {replacementRoomId && (
              <SpaceTombstone roomId={spaceId} replacementRoomId={replacementRoomId} />
            )}
            <NavCategory
              style={{
                height: virtualizer.getTotalSize(),
                position: 'relative',
              }}
            >
              {virtualizer.getVirtualItems().map((vItem) => {
                const item = hierarchyItems[vItem.index] ?? {};
                if (!item) return null;
                const { roomId } = item;

                if (spaceRooms.has(roomId)) {
                  const categoryId = makeNavCategoryId(spaceId, roomId);

                  return (
                    <VirtualTile
                      virtualItem={vItem}
                      key={vItem.index}
                      ref={virtualizer.measureElement}
                    >
                      <div
                        style={{ paddingTop: vItem.index === 0 ? undefined : config.space.S400 }}
                      >
                        <SidebarDnDItem
                          data={{
                            caramelSidebarDnD: true,
                            kind: 'category',
                            roomId,
                            parentId: item.parentId ?? spaceId,
                          }}
                        >
                          <SpaceCategoryHeader
                            rootSpaceId={spaceId}
                            categoryId={roomId}
                            data-category-id={categoryId}
                            onToggle={handleCategoryClick}
                            closed={closedCategories.has(categoryId)}
                            name={
                              roomId === spaceId
                                ? t('Channels')
                                : getRoomName(roomId) ?? t('Unknown')
                            }
                          />
                        </SidebarDnDItem>
                      </div>
                    </VirtualTile>
                  );
                }

                if (unjoined.has(roomId)) {
                  return (
                    <VirtualTile
                      virtualItem={vItem}
                      key={vItem.index}
                      ref={virtualizer.measureElement}
                    >
                      <SidebarDnDItem
                        data={{
                          caramelSidebarDnD: true,
                          kind: 'channel',
                          roomId,
                          parentId: item.parentId ?? spaceId,
                          unjoined: true,
                        }}
                      >
                        <UnjoinedChannelItem
                          roomId={roomId}
                          chunk={serverDirectory.get(roomId)}
                          via={item.content.via}
                          onJoined={setRoomToOpen}
                        />
                      </SidebarDnDItem>
                    </VirtualTile>
                  );
                }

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
                    <SidebarDnDItem
                      data={{
                        caramelSidebarDnD: true,
                        kind: 'channel',
                        roomId,
                        parentId: item.parentId ?? spaceId,
                      }}
                    >
                      <RoomNavItem
                        roomId={roomId}
                        roomName={getRoomName(roomId) ?? 'Unknown'}
                        avatarUrl={getRoomAvatar(roomId)}
                        selected={selectedRoomId === roomId}
                        showAvatar={showAvatar || mDirects.has(roomId)}
                        joinRule={roomToJoinRule.get(roomId)}
                        linkPath={getToLink(roomId)}
                        notificationMode={getRoomNotificationMode(notificationPreferences, roomId)}
                        notifications={notifications}
                        unread={unreadRooms.has(roomId)}
                      />
                    </SidebarDnDItem>
                    {timeline && threadNotifications && threadNotifications.size > 0 && (
                      <ThreadNavItems
                        linkPath={getToLink(roomId)}
                        roomSelected={selectedRoomId === roomId}
                        timeline={timeline}
                        threadNotifications={threadNotifications}
                      />
                    )}
                  </VirtualTile>
                );
              })}
            </NavCategory>
          </Box>
        </SidebarDnDProvider>
      </PageNavContent>
      <FirstStepsCard />
      <UserPanel />
    </PageNav>
  );
}
