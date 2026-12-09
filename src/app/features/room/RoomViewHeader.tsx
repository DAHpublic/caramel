/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { MouseEventHandler, forwardRef, useState } from 'react';
import { useAtomValue } from 'jotai';
import FocusTrap from 'focus-trap-react';
import {
  Box,
  Avatar,
  Text,
  Overlay,
  OverlayCenter,
  OverlayBackdrop,
  IconButton,
  Icon,
  Icons,
  Tooltip,
  TooltipProvider,
  Menu,
  MenuItem,
  toRem,
  config,
  Line,
  PopOut,
  RectCords,
  Badge,
  Spinner,
  Button,
} from 'folds';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/page';
import { RoomAvatar, RoomIcon } from '../../components/room-avatar';
import { UseStateProvider } from '../../components/UseStateProvider';
import { RoomTopicViewer } from '../../components/room-topic-viewer';
import { useRoom } from '../../hooks/useRoom';
import { usePeopleDrawer } from '../../state/hooks/peopleDrawer';
import { useSpaceOptionally } from '../../hooks/useSpace';
import { getHomeSearchPath, getSpaceSearchPath, withSearchParam } from '../../pages/pathUtils';
import { _SearchPathSearchParams } from '../../pages/paths';
import * as css from './RoomViewHeader.css';
import { usePowerLevelsContext } from '../../hooks/usePowerLevels';
import { copyToClipboard } from '../../utils/dom';
import { LeaveRoomPrompt } from '../../components/leave-room-prompt';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { stopPropagation } from '../../utils/keyboard';
import { getMatrixToRoom } from '../../plugins/matrix-to';
import { getViaServers } from '../../plugins/via-servers';
import { BackRouteHandler } from '../../components/BackRouteHandler';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useRoomPinnedEvents } from '../../hooks/useRoomPinnedEvents';
import { RoomPinMenu } from './room-pin-menu';
import { useOpenRoomSettings } from '../../state/hooks/roomSettings';
import { RoomNotificationModeSwitcher } from '../../components/RoomNotificationSwitcher';
import {
  getRoomNotificationMode,
  getRoomNotificationModeIcon,
  useRoomsNotificationPreferencesContext,
} from '../../hooks/useRoomsNotificationPreferences';
import { JumpToTime } from './jump-to-time';
import { useRoomNavigate } from '../../hooks/useRoomNavigate';
import { useRoomCreators } from '../../hooks/useRoomCreators';
import { useRoomPermissions } from '../../hooks/useRoomPermissions';
import { InviteUserPrompt } from '../../components/invite-user-prompt';
import { useClient } from '../../hooks/useClient';
import { useObservableValue } from '../../hooks/useObservableValue';
import { usePresenceLabel, useUserPresence } from '../../hooks/useUserPresence';
import { PresenceBadge } from '../../components/presence';
import { nameInitials } from '../../utils/common';
import { useRoomHeroes } from '../../hooks/storage/useRoomHeros';
import { useGetRoomName } from '../../hooks/storage/useGetRoomName';
import { useGetRoomAvatar } from '../../hooks/storage/useGetRoomAvatar';
import { mxcToHttp } from '../../../client/mxcToHttp';
import { useRoomTopic } from '../../hooks/storage/useRoomTopic';
import {
  useRoomNotifications,
  useRoomTotalNotifications,
  useThreadsTotalNotifications,
} from '../../state/hooks/roomNotifications';
import { roomToNotificationsAtom } from '../../state/room/roomToNotifications';
import { ContainerColor } from '../../styles/ContainerColor.css';
import { RoomSettingsPage } from '../../state/roomSettings';
import { RoomAccessIndicator } from '../../components/RoomAccessIndicator';
import { useCallEmbed, useCallStart } from '../../hooks/useCallEmbed';
import { useLivekitSupport } from '../../hooks/useLivekitSupport';
import { webRTCSupported } from '../../utils/rtc';
import { StateEvent } from '../../../types/matrix/room';
import { isCallRoom } from '../../utils/room';
import { mDirectAtom } from '../../state/mDirectList';
import { ThreadsMenu } from './threads-menu';
import { millify } from '../../plugins/millify';
import { useMarkAsRead } from '../../hooks/useMarkAsRead';
import { useRoomUnread } from '../../state/hooks/unread';
import { unreadRoomsAtom } from '../../state/room/roomToUnread';
import { t } from '../../i18n';

type RoomMenuProps = {
  requestClose: () => void;
};
const RoomMenu = forwardRef<HTMLDivElement, RoomMenuProps>(({ requestClose }, ref) => {
  const ct = useClient();
  const roomId = useRoom();
  const navigate = useNavigate();
  const spaceId = useSpaceOptionally();
  const encryptedRooms = useObservableValue(ct.encryptedRooms);

  const roomNotifications = useRoomNotifications(roomId, roomToNotificationsAtom);
  const notifications = useRoomTotalNotifications(roomNotifications);
  const unread = useRoomUnread(roomId, unreadRoomsAtom);
  const unreadOrNotification = (notifications && notifications.count > 0) || unread;

  const powerLevels = usePowerLevelsContext();
  const creators = useRoomCreators(roomId);

  const permissions = useRoomPermissions(creators, powerLevels);
  const canInvite = permissions.action('invite', ct.session.userId);
  const notificationPreferences = useRoomsNotificationPreferencesContext();
  const notificationMode = getRoomNotificationMode(notificationPreferences, roomId);
  const { navigateRoom } = useRoomNavigate();
  const markAsRead = useMarkAsRead(roomId);

  const [invitePrompt, setInvitePrompt] = useState(false);

  const handleMarkAsRead = () => {
    markAsRead();
    requestClose();
  };

  const handleSearchClick = () => {
    const searchParams: _SearchPathSearchParams = {
      rooms: roomId,
    };
    const path = spaceId
      ? getSpaceSearchPath(ct.roomToAlias.read.get(spaceId) ?? spaceId)
      : getHomeSearchPath();
    navigate(withSearchParam(path, searchParams));
  };

  const handleInvite = () => {
    setInvitePrompt(true);
  };

  const handleCopyLink = () => {
    const alias = ct.roomToAlias.read.get(roomId);
    const viaServers = alias ? undefined : getViaServers(creators, powerLevels);
    copyToClipboard(getMatrixToRoom(alias ?? roomId, viaServers));
    requestClose();
  };

  const openRoomSettings = useOpenRoomSettings();
  const parentSpaceId = useSpaceOptionally();
  const handleOpenSettings = () => {
    openRoomSettings(roomId, parentSpaceId);
    requestClose();
  };

  return (
    <Menu ref={ref} style={{ maxWidth: toRem(160), width: '100vw' }}>
      {invitePrompt && (
        <InviteUserPrompt
          roomId={roomId}
          requestClose={() => {
            setInvitePrompt(false);
            requestClose();
          }}
        />
      )}
      <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
        <MenuItem
          onClick={handleMarkAsRead}
          size="300"
          after={<Icon size="100" src={Icons.CheckTwice} />}
          radii="300"
          disabled={!unreadOrNotification}
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Mark as Read')}
          </Text>
        </MenuItem>
        <RoomNotificationModeSwitcher roomId={roomId} value={notificationMode}>
          {(handleOpen, opened, changing) => (
            <MenuItem
              size="300"
              after={
                changing ? (
                  <Spinner size="100" variant="Secondary" />
                ) : (
                  <Icon size="100" src={getRoomNotificationModeIcon(notificationMode)} />
                )
              }
              radii="300"
              aria-pressed={opened}
              onClick={handleOpen}
            >
              <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                {t('Notifications')}
              </Text>
            </MenuItem>
          )}
        </RoomNotificationModeSwitcher>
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
        {!encryptedRooms.has(roomId) && (
          <MenuItem
            onClick={handleSearchClick}
            size="300"
            after={<Icon size="100" src={Icons.Search} />}
            radii="300"
          >
            <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
              {t('Search')}
            </Text>
          </MenuItem>
        )}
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
          onClick={handleOpenSettings}
          size="300"
          after={<Icon size="100" src={Icons.Setting} />}
          radii="300"
        >
          <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
            {t('Room Settings')}
          </Text>
        </MenuItem>
        <UseStateProvider initial={false}>
          {(promptJump, setPromptJump) => (
            <>
              <MenuItem
                onClick={() => setPromptJump(true)}
                size="300"
                after={<Icon size="100" src={Icons.RecentClock} />}
                radii="300"
                aria-pressed={promptJump}
              >
                <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                  {t('Jump to Time')}
                </Text>
              </MenuItem>
              {promptJump && (
                <JumpToTime
                  onSubmit={(eventId) => {
                    setPromptJump(false);
                    navigateRoom(roomId, eventId);
                    requestClose();
                  }}
                  onCancel={() => setPromptJump(false)}
                />
              )}
            </>
          )}
        </UseStateProvider>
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
                  {t('Leave Room')}
                </Text>
              </MenuItem>
              {promptLeave && (
                <LeaveRoomPrompt
                  roomId={roomId}
                  onDone={requestClose}
                  onCancel={() => setPromptLeave(false)}
                />
              )}
            </>
          )}
        </UseStateProvider>
      </Box>
    </Menu>
  );
});

type CallMenuProps = {
  onVoiceCall: () => void;
  onVideoCall: () => void;
  requestClose: () => void;
};
const CallMenu = forwardRef<HTMLDivElement, CallMenuProps>(
  ({ requestClose, onVoiceCall, onVideoCall }, ref) => {
    const handleVoice = () => {
      onVoiceCall();
      requestClose();
    };
    const handleVideo = () => {
      onVideoCall();
      requestClose();
    };

    return (
      <Menu ref={ref} style={{ padding: config.space.S200, minWidth: toRem(150) }}>
        <Box direction="Column" gap="200">
          <Text size="L400">{t('Start Call')}</Text>
          <Box direction="Column" gap="200">
            <Button
              size="300"
              variant="Success"
              fill="Soft"
              outlined
              radii="300"
              before={<Icon size="100" src={Icons.Phone} filled />}
              onClick={handleVoice}
            >
              <Text size="B300">{t('Voice')}</Text>
            </Button>
            <Button
              size="300"
              variant="Success"
              radii="300"
              before={<Icon size="100" src={Icons.VideoCamera} filled />}
              onClick={handleVideo}
            >
              <Text size="B300">{t('Video')}</Text>
            </Button>
          </Box>
        </Box>
      </Menu>
    );
  }
);

type HeaderCallButtonProps = {
  label: string;
  icon: typeof Icons[keyof typeof Icons];
  disabled?: boolean;
  onClick: () => void;
};
function HeaderCallButton({ label, icon, disabled, onClick }: HeaderCallButtonProps) {
  return (
    <TooltipProvider
      position="Bottom"
      offset={4}
      tooltip={
        <Tooltip>
          <Text size="L400">{label}</Text>
        </Tooltip>
      }
    >
      {(triggerRef) => (
        <IconButton
          variant="Surface"
          fill="None"
          ref={triggerRef}
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
        >
          <Icon size="400" src={icon} filled />
        </IconButton>
      )}
    </TooltipProvider>
  );
}

/** Caramel: in a DM the header shows whether the other person is around. */
function DirectPresenceLine({ userId }: { userId: string }) {
  const presence = useUserPresence(userId);
  const label = usePresenceLabel();
  if (!presence) return null;
  return (
    <Box alignItems="Center" gap="100">
      <PresenceBadge presence={presence.presence} size="200" />
      <Text size="T200" priority="300" truncate>
        {presence.status || label[presence.presence]}
      </Text>
    </Box>
  );
}

/** Caramel: direct messages get Discord-style voice and video call buttons. */
function DirectCallButtons() {
  const roomId = useRoom();
  const callEmbed = useCallEmbed();
  const startCall = useCallStart();
  const callStarted = callEmbed?.roomId === roomId;
  const inAnotherCall = !!callEmbed && !callStarted;
  const busy = 'Already in another call — End the current call first!';

  return (
    <>
      <HeaderCallButton
        label={inAnotherCall ? busy : t('Start Voice Call')}
        icon={Icons.Phone}
        disabled={inAnotherCall || callStarted}
        onClick={() => startCall(roomId, { microphone: true, video: false, sound: true })}
      />
      <HeaderCallButton
        label={inAnotherCall ? busy : t('Start Video Call')}
        icon={Icons.VideoCamera}
        disabled={inAnotherCall || callStarted}
        onClick={() => startCall(roomId, { microphone: true, video: true, sound: true })}
      />
    </>
  );
}

function CallButton() {
  const roomId = useRoom();

  const callEmbed = useCallEmbed();
  const startCall = useCallStart();
  const callStarted = callEmbed && callEmbed.roomId === roomId;
  const inAnotherCall = callEmbed && !callStarted;
  const [menuAnchor, setMenuAnchor] = useState<RectCords>();

  const handleOpenMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    setMenuAnchor(evt.currentTarget.getBoundingClientRect());
  };

  return (
    <>
      <TooltipProvider
        position="Bottom"
        offset={4}
        tooltip={
          <Tooltip>
            {inAnotherCall ? (
              <Text size="L400">
                {t('Already in another call — End the current call to join!')}
              </Text>
            ) : (
              <Text>{t('Call')}</Text>
            )}
          </Tooltip>
        }
      >
        {(triggerRef) => (
          <IconButton
            variant="Surface"
            fill="None"
            ref={triggerRef}
            onClick={handleOpenMenu}
            onContextMenu={(evt) => {
              evt.preventDefault();
              startCall(roomId, {
                microphone: true,
                video: true,
                sound: true,
              });
            }}
            disabled={inAnotherCall || callStarted}
            aria-pressed={!!menuAnchor}
          >
            <Icon size="400" src={Icons.VideoCamera} filled={!!menuAnchor} />
          </IconButton>
        )}
      </TooltipProvider>
      <PopOut
        anchor={menuAnchor}
        position="Bottom"
        align="Center"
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
            <CallMenu
              onVideoCall={() => startCall(roomId, { microphone: true, video: true, sound: true })}
              onVoiceCall={() => startCall(roomId, { microphone: true, video: false, sound: true })}
              requestClose={() => setMenuAnchor(undefined)}
            />
          </FocusTrap>
        }
      />
    </>
  );
}

export function RoomViewHeader({ callView }: { callView?: boolean }) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const screenSize = useScreenSizeContext();
  const roomId = useRoom();
  const spaceId = useSpaceOptionally();
  const [menuAnchor, setMenuAnchor] = useState<RectCords>();
  const [pinMenuAnchor, setPinMenuAnchor] = useState<RectCords>();
  const [threadsMenuAnchor, setThreadsMenuAnchor] = useState<RectCords>();
  const roomToJoinRule = useObservableValue(ct.roomToJoinRule);
  const notifications = useRoomNotifications(roomId, roomToNotificationsAtom);
  const threadNotifications = useThreadsTotalNotifications(notifications?.threads);

  const creators = useRoomCreators(roomId);
  const powerLevels = usePowerLevelsContext();
  const permissions = useRoomPermissions(creators, powerLevels);
  const hasCallPermission = permissions.stateEvent(
    StateEvent.GroupCallMemberPrefix,
    ct.session.userId
  );
  const livekitSupported = useLivekitSupport();
  const rtcSupported = webRTCSupported();
  const directs = useAtomValue(mDirectAtom);
  const isDirect = directs.has(roomId);
  const directUserId = useObservableValue(ct.directRoomToUser).get(roomId);

  const pinnedEvents = useRoomPinnedEvents(roomId);

  const getRoomHeroes = useRoomHeroes();
  const getRoomName = useGetRoomName(getRoomHeroes);
  const getRoomAvatar = useGetRoomAvatar(getRoomHeroes);

  const avatarMxc = getRoomAvatar(roomId);
  const name = getRoomName(roomId) ?? 'Unknown';
  const topic = useRoomTopic(roomId);
  const avatarUrl = avatarMxc
    ? mxcToHttp(ct.session.baseUrl, avatarMxc, useAuthentication).thumbnail({
        width: 96,
        height: 96,
        method: 'crop',
      })
    : undefined;

  const [peopleDrawer, setPeopleDrawer] = usePeopleDrawer(roomId);

  const handleOpenMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    setMenuAnchor(evt.currentTarget.getBoundingClientRect());
  };

  const handleOpenPinMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    setPinMenuAnchor(evt.currentTarget.getBoundingClientRect());
  };

  const handleOpenThreadsMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    setThreadsMenuAnchor(evt.currentTarget.getBoundingClientRect());
  };

  // Caramel: desktop channel header reads "# name | topic" in one line.
  const inlineTopic = !isDirect && screenSize !== ScreenSize.Mobile;
  let nameSize: 'H3' | 'H4' | 'H5' = topic || directUserId ? 'H5' : 'H3';
  if (inlineTopic) nameSize = 'H4';

  const openRoomSettings = useOpenRoomSettings();
  const handleMemberToggle = () => {
    if (callView) {
      openRoomSettings(roomId, spaceId, { page: RoomSettingsPage.MembersPage });
      return;
    }
    setPeopleDrawer(!peopleDrawer);
  };

  return (
    <PageHeader
      className={ContainerColor({ variant: 'Surface' })}
      balance={screenSize === ScreenSize.Mobile}
    >
      <Box grow="Yes" gap="300">
        {screenSize === ScreenSize.Mobile && (
          <BackRouteHandler>
            {(onBack) => (
              <Box shrink="No" alignItems="Center">
                <IconButton fill="None" onClick={onBack}>
                  <Icon src={Icons.ArrowLeft} />
                </IconButton>
              </Box>
            )}
          </BackRouteHandler>
        )}
        <Box grow="Yes" alignItems="Center" gap="300">
          {/* Caramel: channels show a plain # / speaker like Discord; only
              direct chats (people) get an avatar in the header. */}
          {screenSize !== ScreenSize.Mobile && isDirect && (
            <Avatar size="300">
              <RoomAvatar
                roomId={roomId}
                src={avatarUrl}
                alt={name}
                renderFallback={() => (
                  <Text as="span" size="H6">
                    {nameInitials(name)}
                  </Text>
                )}
              />
            </Avatar>
          )}
          {!isDirect && (
            <RoomIcon
              className={css.HeaderChannelIcon}
              size="300"
              joinRule={roomToJoinRule.get(roomId)}
              roomType={ct.roomToType.read.get(roomId)}
            />
          )}
          <Box
            direction={inlineTopic ? 'Row' : 'Column'}
            alignItems={inlineTopic ? 'Center' : undefined}
            gap={inlineTopic ? '300' : undefined}
          >
            <Box shrink="No" alignItems="Center" gap="200" style={{ maxWidth: '100%' }}>
              <Text size={nameSize} truncate>
                {name}
              </Text>
              {!isDirect && <RoomAccessIndicator roomId={roomId} />}
            </Box>
            {!topic && isDirect && directUserId && <DirectPresenceLine userId={directUserId} />}
            {topic && (
              <UseStateProvider initial={false}>
                {(viewTopic, setViewTopic) => (
                  <>
                    <Overlay open={viewTopic} backdrop={<OverlayBackdrop />}>
                      <OverlayCenter>
                        <FocusTrap
                          focusTrapOptions={{
                            initialFocus: false,
                            clickOutsideDeactivates: true,
                            onDeactivate: () => setViewTopic(false),
                            escapeDeactivates: stopPropagation,
                          }}
                        >
                          <RoomTopicViewer
                            name={name}
                            topic={topic}
                            requestClose={() => setViewTopic(false)}
                          />
                        </FocusTrap>
                      </OverlayCenter>
                    </Overlay>
                    {inlineTopic && <span className={css.HeaderDivider} aria-hidden />}
                    <Text
                      as="button"
                      type="button"
                      onClick={() => setViewTopic(true)}
                      className={css.HeaderTopic}
                      size={inlineTopic ? 'T300' : 'T200'}
                      priority="300"
                      truncate
                    >
                      {topic}
                    </Text>
                  </>
                )}
              </UseStateProvider>
            )}
          </Box>
        </Box>

        <Box shrink="No">
          <TooltipProvider
            position="Bottom"
            offset={4}
            tooltip={
              <Tooltip>
                <Text>{t('Pinned Messages')}</Text>
              </Tooltip>
            }
          >
            {(triggerRef) => (
              <IconButton
                fill="None"
                style={{ position: 'relative' }}
                onClick={handleOpenPinMenu}
                ref={triggerRef}
                aria-pressed={!!pinMenuAnchor}
              >
                {pinnedEvents.length > 0 && (
                  <Badge
                    style={{
                      position: 'absolute',
                      left: toRem(3),
                      top: toRem(3),
                    }}
                    variant="Secondary"
                    size="400"
                    fill="Solid"
                    radii="Pill"
                  >
                    <Text as="span" size="L400">
                      {pinnedEvents.length}
                    </Text>
                  </Badge>
                )}
                <Icon size="400" src={Icons.Pin} filled={!!pinMenuAnchor} />
              </IconButton>
            )}
          </TooltipProvider>

          <TooltipProvider
            position="Bottom"
            offset={4}
            tooltip={
              <Tooltip>
                <Text>{t('Threads')}</Text>
              </Tooltip>
            }
          >
            {(triggerRef) => (
              <IconButton
                style={{ position: 'relative' }}
                onClick={handleOpenThreadsMenu}
                ref={triggerRef}
                aria-pressed={!!threadsMenuAnchor}
              >
                {threadNotifications.count > 0 && (
                  <Badge
                    style={{
                      position: 'absolute',
                      left: toRem(3),
                      top: toRem(3),
                    }}
                    variant={threadNotifications.highlight ? 'Success' : 'Secondary'}
                    size="400"
                    fill="Solid"
                    radii="Pill"
                  >
                    <Text as="span" size="L400">
                      {millify(threadNotifications.count)}
                    </Text>
                  </Badge>
                )}
                <Icon size="400" src={Icons.Thread} filled={!!threadsMenuAnchor} />
              </IconButton>
            )}
          </TooltipProvider>

          <PopOut
            anchor={pinMenuAnchor}
            position="Bottom"
            content={
              <FocusTrap
                focusTrapOptions={{
                  initialFocus: false,
                  returnFocusOnDeactivate: false,
                  onDeactivate: () => setPinMenuAnchor(undefined),
                  clickOutsideDeactivates: true,
                  isKeyForward: (evt: KeyboardEvent) => evt.key === 'ArrowDown',
                  isKeyBackward: (evt: KeyboardEvent) => evt.key === 'ArrowUp',
                  escapeDeactivates: stopPropagation,
                }}
              >
                <RoomPinMenu requestClose={() => setPinMenuAnchor(undefined)} />
              </FocusTrap>
            }
          />

          {threadsMenuAnchor && (
            <PopOut
              anchor={threadsMenuAnchor}
              position="Bottom"
              content={
                <FocusTrap
                  focusTrapOptions={{
                    initialFocus: false,
                    returnFocusOnDeactivate: false,
                    onDeactivate: () => setThreadsMenuAnchor(undefined),
                    clickOutsideDeactivates: true,
                    isKeyForward: (evt: KeyboardEvent) => evt.key === 'ArrowDown',
                    isKeyBackward: (evt: KeyboardEvent) => evt.key === 'ArrowUp',
                    escapeDeactivates: stopPropagation,
                  }}
                >
                  <ThreadsMenu requestClose={() => setThreadsMenuAnchor(undefined)} />
                </FocusTrap>
              }
            />
          )}

          {!isCallRoom(ct.roomToType.read.get(roomId)) &&
            livekitSupported &&
            rtcSupported &&
            hasCallPermission &&
            (directs.has(roomId) ? <DirectCallButtons /> : <CallButton />)}

          {screenSize === ScreenSize.Desktop && (
            <TooltipProvider
              position="Bottom"
              offset={4}
              tooltip={
                <Tooltip>
                  {callView ? (
                    <Text>{t('Members')}</Text>
                  ) : (
                    <Text>{peopleDrawer ? t('Hide Members') : t('Show Members')}</Text>
                  )}
                </Tooltip>
              }
            >
              {(triggerRef) => (
                <IconButton fill="None" ref={triggerRef} onClick={handleMemberToggle}>
                  <Icon size="400" src={Icons.User} />
                </IconButton>
              )}
            </TooltipProvider>
          )}

          <TooltipProvider
            position="Bottom"
            align="End"
            offset={4}
            tooltip={
              <Tooltip>
                <Text>{t('More Options')}</Text>
              </Tooltip>
            }
          >
            {(triggerRef) => (
              <IconButton
                fill="None"
                onClick={handleOpenMenu}
                ref={triggerRef}
                aria-pressed={!!menuAnchor}
              >
                <Icon size="400" src={Icons.VerticalDots} filled={!!menuAnchor} />
              </IconButton>
            )}
          </TooltipProvider>
          <PopOut
            anchor={menuAnchor}
            position="Bottom"
            align="End"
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
                <RoomMenu requestClose={() => setMenuAnchor(undefined)} />
              </FocusTrap>
            }
          />
        </Box>
      </Box>
    </PageHeader>
  );
}
