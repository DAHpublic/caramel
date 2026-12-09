import React, { ReactNode, useCallback, useMemo } from 'react';
import { useAtomValue, useSetAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import {
  Avatar,
  Box,
  Button,
  Icon,
  Icons,
  Scroll,
  Spinner,
  Text,
  color,
  config,
  toRem,
} from 'folds';
import { postJoin, postLeave } from 'neurone/lib/api/matrix/client/v3/rooms';
import { parseMatrixResp } from 'neurone/lib/matrix-request';
import { MessageEventWithoutRoomId } from 'neurone/lib/api/types';
import * as css from './HomeOverview.css';
import { Page, PageContent } from '../../../components/page';
import { useClient } from '../../../hooks/useClient';
import { allRoomsAtom } from '../../../state/room-list/roomList';
import { mDirectAtom } from '../../../state/mDirectList';
import { roomToParentsAtom } from '../../../state/room/roomToParents';
import { useObservableValue } from '../../../hooks/useObservableValue';
import { useRoomsLatestEvent } from '../../../hooks/useRoomsLatestEvent';
import { activityTsScope, factoryRoomIdByActivity } from '../../../utils/sort';
import {
  getRoomTotalNotifications,
  useRoomsNotifications,
} from '../../../state/hooks/roomNotifications';
import { roomToNotificationsAtom } from '../../../state/room/roomToNotifications';
import { unreadRoomsAtom } from '../../../state/room/roomToUnread';
import { useRoomsUnread } from '../../../state/hooks/unread';
import { useRoomHeroes } from '../../../hooks/storage/useRoomHeros';
import { GetRoomNameCallback, useGetRoomName } from '../../../hooks/storage/useGetRoomName';
import { GetRoomAvatarCallback, useGetRoomAvatar } from '../../../hooks/storage/useGetRoomAvatar';
import { useMediaAuthentication } from '../../../hooks/useMediaAuthentication';
import { mxcToHttp } from '../../../../client/mxcToHttp';
import { RoomAvatar, RoomIcon } from '../../../components/room-avatar';
import { UserAvatar } from '../../../components/user-avatar';
import { UnreadBadge } from '../../../components/unread-badge';
import { Time } from '../../../components/message';
import { nameInitials } from '../../../utils/common';
import { getOrphanParents, isCallRoom } from '../../../utils/room';
import { useRoomNavigate } from '../../../hooks/useRoomNavigate';
import { useRoomMember } from '../../../hooks/useRoomMember';
import { useUserProfile } from '../../../hooks/useUserProfile';
import { useAllPresence } from '../../../hooks/useUserPresence';
import { useActiveCallRooms } from '../../../hooks/useCall';
import { useCallEmbed } from '../../../hooks/useCallEmbed';
import { useJoinVoiceChannel } from '../../../features/room-nav/useJoinVoiceChannel';
import { InviteData, useInviteRooms } from '../../../hooks/storage/useInviteRooms';
import { AsyncStatus, useAsyncCallback } from '../../../hooks/useAsyncCallback';
import { deleteInviteRooms } from '../../../../client/syncWriter/utils';
import { addRoomIdToMDirect } from '../../../utils/matrix';
import { useSetting } from '../../../state/hooks/settings';
import { searchModalAtom } from '../../../state/searchModal';
import { getHomeCreatePath, getInboxInvitesPath, getInboxNotificationsPath } from '../../pathUtils';
import { useDirectRooms } from '../direct/useDirectRooms';
import { MessageEvent } from '../../../../types/matrix/room';
import { t } from '../../../i18n';

/**
 * Caramel: the home overview. Instead of an empty welcome screen it shows what
 * matters right now: active voice channels, recently used channels from all
 * servers, recent chats, invites, mentions and who is online.
 */

const MAX_CHANNELS = 6;
const MAX_CHATS = 5;
const MAX_INVITES = 3;
const MAX_MENTIONS = 4;
const MAX_ONLINE = 8;

const cardStyle = {
  backgroundColor: color.SurfaceVariant.Container,
  color: color.SurfaceVariant.OnContainer,
  border: `${config.borderWidth.B300} solid ${color.SurfaceVariant.ContainerLine}`,
  borderRadius: config.radii.R400,
};

const plainButtonStyle = {
  ...cardStyle,
  font: 'inherit',
  textAlign: 'left' as const,
  cursor: 'pointer',
  width: '100%',
};

function SectionTitle({
  id,
  children,
  after,
}: {
  id: string;
  children: ReactNode;
  after?: ReactNode;
}) {
  return (
    <Box alignItems="Center" justifyContent="SpaceBetween" gap="200">
      <Text id={id} as="h2" size="L400" priority="300">
        {children}
      </Text>
      {after}
    </Box>
  );
}

function RoomAvatarSmall({
  roomId,
  size,
  getRoomName,
  getRoomAvatar,
}: {
  roomId: string;
  size: '200' | '300' | '400';
  getRoomName: GetRoomNameCallback;
  getRoomAvatar: GetRoomAvatarCallback;
}) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const mxc = getRoomAvatar(roomId);
  const name = getRoomName(roomId);
  return (
    <Avatar size={size} radii="400">
      <RoomAvatar
        roomId={roomId}
        src={
          mxc
            ? mxcToHttp(ct.session.baseUrl, mxc, useAuthentication).thumbnail({
                width: 96,
                height: 96,
                method: 'crop',
              })
            : undefined
        }
        alt={name}
        renderFallback={() =>
          name ? (
            <Text as="span" size="H6">
              {nameInitials(name, 2)}
            </Text>
          ) : (
            <RoomIcon size="100" roomType={ct.roomToType.read.get(roomId)} filled />
          )
        }
      />
    </Avatar>
  );
}

function PersonAvatar({ userId, size }: { userId: string; size: '200' | '300' }) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const profile = useUserProfile(userId);
  const name = profile?.displayName ?? userId;
  return (
    <Avatar size={size} radii="400">
      <UserAvatar
        userId={userId}
        src={
          profile?.avatarUrl
            ? mxcToHttp(ct.session.baseUrl, profile.avatarUrl, useAuthentication).thumbnail({
                width: 64,
                height: 64,
                method: 'crop',
              })
            : undefined
        }
        alt={name}
        renderFallback={() => <Text size="H6">{nameInitials(name)}</Text>}
      />
    </Avatar>
  );
}

const getEventPreview = (event: MessageEventWithoutRoomId): string => {
  if (event.type === MessageEvent.RoomMessageEncrypted) return t('Encrypted message');
  if (event.type === MessageEvent.Sticker) return t('sent a sticker');
  const content = event.content as Record<string, unknown>;
  switch (content.msgtype) {
    case 'm.image':
      return t('sent an image');
    case 'm.video':
      return t('sent a video');
    case 'm.audio':
      return t('sent an audio file');
    case 'm.file':
      return t('sent a file');
    default:
      return typeof content.body === 'string' ? content.body : '';
  }
};

function MessagePreview({ roomId, event }: { roomId: string; event?: MessageEventWithoutRoomId }) {
  const ct = useClient();
  const { getName } = useRoomMember(roomId, event?.sender ?? '');
  if (!event) {
    return (
      <Text size="T300" priority="300" truncate>
        {t('No messages yet')}
      </Text>
    );
  }
  const own = event.sender === ct.session.userId;
  return (
    <Text size="T300" priority="300" truncate>
      <b>{own ? t('You') : getName()}:</b> {getEventPreview(event)}
    </Text>
  );
}

type RoomInfoProps = {
  roomId: string;
  latest?: MessageEventWithoutRoomId;
  unreadCount: number;
  highlight: boolean;
  unread: boolean;
  getRoomName: GetRoomNameCallback;
  getRoomAvatar: GetRoomAvatarCallback;
  onOpen: (roomId: string) => void;
};

function ChannelCard({
  roomId,
  latest,
  unreadCount,
  highlight,
  unread,
  getRoomName,
  getRoomAvatar,
  onOpen,
}: RoomInfoProps) {
  const roomToParents = useAtomValue(roomToParentsAtom);
  const [hour24Clock] = useSetting('hour24Clock');
  const [dateFormatString] = useSetting('dateFormatString');
  const spaceId = getOrphanParents(roomToParents, roomId)[0];

  return (
    <button
      className={css.HoverCard}
      type="button"
      onClick={() => onOpen(roomId)}
      style={{ ...plainButtonStyle, padding: config.space.S300 }}
    >
      <Box direction="Column" gap="200">
        <Box alignItems="Center" gap="200">
          {spaceId ? (
            <RoomAvatarSmall
              roomId={spaceId}
              size="300"
              getRoomName={getRoomName}
              getRoomAvatar={getRoomAvatar}
            />
          ) : (
            <Avatar size="300" radii="400">
              <Icon src={Icons.Hash} size="100" />
            </Avatar>
          )}
          <Box direction="Column" grow="Yes" style={{ minWidth: 0 }}>
            <Text size="T400" truncate style={{ fontWeight: unread ? 700 : 600 }}>
              # {getRoomName(roomId) ?? roomId}
            </Text>
            <Text size="T200" priority="300" truncate>
              {spaceId ? getRoomName(spaceId) : t('Home')}
            </Text>
          </Box>
          {unreadCount > 0 && <UnreadBadge highlight={highlight} count={unreadCount} />}
        </Box>
        <MessagePreview roomId={roomId} event={latest} />
        {latest && (
          <Time
            size="T200"
            priority="300"
            ts={latest.origin_server_ts}
            hour24Clock={hour24Clock}
            dateFormatString={dateFormatString}
          />
        )}
      </Box>
    </button>
  );
}

function ChatRow({
  roomId,
  latest,
  unreadCount,
  highlight,
  unread,
  getRoomName,
  getRoomAvatar,
  onOpen,
  last,
}: RoomInfoProps & { last: boolean }) {
  const ct = useClient();
  const encryptedRooms = useObservableValue(ct.encryptedRooms);
  const [hour24Clock] = useSetting('hour24Clock');
  const [dateFormatString] = useSetting('dateFormatString');

  return (
    <button
      className={css.HoverCard}
      type="button"
      onClick={() => onOpen(roomId)}
      style={{
        all: 'unset',
        boxSizing: 'border-box',
        cursor: 'pointer',
        width: '100%',
        padding: `${config.space.S200} ${config.space.S300}`,
        borderBottom: last
          ? undefined
          : `${config.borderWidth.B300} solid ${color.SurfaceVariant.ContainerLine}`,
      }}
    >
      <Box alignItems="Center" gap="300">
        <RoomAvatarSmall
          roomId={roomId}
          size="400"
          getRoomName={getRoomName}
          getRoomAvatar={getRoomAvatar}
        />
        <Box direction="Column" grow="Yes" style={{ minWidth: 0 }}>
          <Box alignItems="Center" gap="100">
            <Text size="T400" truncate style={{ fontWeight: unread ? 700 : 600 }}>
              {getRoomName(roomId) ?? roomId}
            </Text>
            {encryptedRooms.has(roomId) && (
              <Icon size="50" src={Icons.Lock} aria-label={t('Encrypted')} />
            )}
            <Box grow="Yes" />
            {latest && (
              <Time
                size="T200"
                priority="300"
                ts={latest.origin_server_ts}
                hour24Clock={hour24Clock}
                dateFormatString={dateFormatString}
              />
            )}
          </Box>
          <Box alignItems="Center" gap="200">
            <Box grow="Yes" style={{ minWidth: 0 }}>
              <MessagePreview roomId={roomId} event={latest} />
            </Box>
            {unreadCount > 0 && <UnreadBadge highlight={highlight} count={unreadCount} />}
          </Box>
        </Box>
      </Box>
    </button>
  );
}

function VoiceCard({
  roomId,
  userIds,
  getRoomName,
}: {
  roomId: string;
  userIds: string[];
  getRoomName: GetRoomNameCallback;
}) {
  const roomToParents = useAtomValue(roomToParentsAtom);
  const callEmbed = useCallEmbed();
  const joinVoiceChannel = useJoinVoiceChannel();
  const { navigateRoom } = useRoomNavigate();
  const spaceId = getOrphanParents(roomToParents, roomId)[0];
  const connected = callEmbed?.roomId === roomId;

  return (
    <Box alignItems="Center" gap="300" style={{ ...cardStyle, padding: config.space.S300 }}>
      <Avatar size="400" radii="400" style={{ backgroundColor: color.Success.Container }}>
        <Icon src={Icons.VolumeHigh} size="200" style={{ color: color.Success.OnContainer }} />
      </Avatar>
      <Box direction="Column" grow="Yes" gap="100" style={{ minWidth: 0 }}>
        <Text size="T400" truncate>
          <b>{getRoomName(roomId) ?? roomId}</b>
          {spaceId && <span style={{ opacity: 0.7 }}> · {getRoomName(spaceId)}</span>}
        </Text>
        <Box alignItems="Center" gap="100">
          {userIds.slice(0, 5).map((userId) => (
            <PersonAvatar key={userId} userId={userId} size="200" />
          ))}
          <Text size="T200" priority="300" style={{ marginLeft: toRem(4) }}>
            {t('{{count}} in voice', { count: userIds.length })}
          </Text>
        </Box>
      </Box>
      {connected ? (
        <Button size="300" variant="Secondary" fill="Soft" onClick={() => navigateRoom(roomId)}>
          <Text size="B300">{t('Open')}</Text>
        </Button>
      ) : (
        <Button
          size="300"
          variant="Success"
          onClick={() => joinVoiceChannel(roomId, () => navigateRoom(roomId))}
        >
          <Text size="B300">{t('Join')}</Text>
        </Button>
      )}
    </Box>
  );
}

function InviteCard({ invite }: { invite: InviteData }) {
  const ct = useClient();
  const { navigateRoom, navigateSpace } = useRoomNavigate();
  const useAuthentication = useMediaAuthentication();

  const [joinState, join] = useAsyncCallback<void, unknown, []>(
    useCallback(async () => {
      const resp = await ct.requestAuthJSON(
        postJoin({ pathParams: { roomId: invite.roomId }, body: {} })
      );
      const [err] = await parseMatrixResp(resp);
      if (err) throw new Error(err.data.error ?? err.data.errcode);
      deleteInviteRooms(ct, [invite.roomId]);
      if (invite.isDirect) await addRoomIdToMDirect(ct, invite.roomId, invite.senderId);
      if (invite.isSpace) navigateSpace(invite.roomId);
      else navigateRoom(invite.roomId);
    }, [ct, invite, navigateRoom, navigateSpace])
  );
  const [leaveState, leave] = useAsyncCallback<void, unknown, []>(
    useCallback(async () => {
      const resp = await ct.requestAuthJSON(postLeave({ pathParams: { roomId: invite.roomId } }));
      const [err] = await parseMatrixResp(resp);
      if (err) throw new Error(err.data.error ?? err.data.errcode);
      deleteInviteRooms(ct, [invite.roomId]);
    }, [ct, invite])
  );
  const joining = joinState.status === AsyncStatus.Loading;
  const leaving = leaveState.status === AsyncStatus.Loading;
  const failed = joinState.status === AsyncStatus.Error || leaveState.status === AsyncStatus.Error;

  return (
    <Box direction="Column" gap="300" style={{ ...cardStyle, padding: config.space.S300 }}>
      <Box alignItems="Center" gap="300">
        <Avatar size="400" radii="400">
          <RoomAvatar
            roomId={invite.roomId}
            src={
              invite.roomAvatar
                ? mxcToHttp(ct.session.baseUrl, invite.roomAvatar, useAuthentication).thumbnail({
                    width: 96,
                    height: 96,
                    method: 'crop',
                  })
                : undefined
            }
            alt={invite.roomName}
            renderFallback={() => <Text size="H6">{nameInitials(invite.roomName, 2)}</Text>}
          />
        </Avatar>
        <Box direction="Column" style={{ minWidth: 0 }}>
          <Text size="T400" truncate>
            <b>{invite.roomName}</b>
          </Text>
          <Text size="T200" priority="300" truncate>
            {invite.isSpace ? t('Server') : t('Channel')} · {invite.senderId}
          </Text>
        </Box>
      </Box>
      {failed && (
        <Text size="T200" style={{ color: color.Critical.Main }}>
          {t('That did not work. Please try again.')}
        </Text>
      )}
      <Box gap="200">
        <Button
          size="300"
          variant="Primary"
          style={{ flexGrow: 1 }}
          onClick={join}
          disabled={joining || leaving}
          before={joining ? <Spinner size="100" variant="Primary" fill="Solid" /> : undefined}
        >
          <Text size="B300">{t('Accept')}</Text>
        </Button>
        <Button
          size="300"
          variant="Secondary"
          fill="Soft"
          style={{ flexGrow: 1 }}
          onClick={leave}
          disabled={joining || leaving}
        >
          <Text size="B300">{t('Decline')}</Text>
        </Button>
      </Box>
    </Box>
  );
}

function OnlineRow({ userId, status }: { userId: string; status: string }) {
  const profile = useUserProfile(userId);
  return (
    <Box alignItems="Center" gap="300" style={{ padding: config.space.S200 }}>
      <Box shrink="No" style={{ position: 'relative' }}>
        <PersonAvatar userId={userId} size="300" />
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            right: toRem(-2),
            bottom: toRem(-2),
            width: toRem(10),
            height: toRem(10),
            borderRadius: '50%',
            backgroundColor: color.Success.Main,
            border: `2px solid ${color.SurfaceVariant.Container}`,
          }}
        />
      </Box>
      <Box direction="Column" style={{ minWidth: 0 }}>
        <Text size="T300" truncate>
          <b>{profile?.displayName ?? userId}</b>
        </Text>
        <Text size="T200" priority="300" truncate>
          {status}
        </Text>
      </Box>
    </Box>
  );
}

export function HomeOverview() {
  const ct = useClient();
  const navigate = useNavigate();
  const { navigateRoom } = useRoomNavigate();
  const setSearchOpen = useSetAtom(searchModalAtom);
  const ownProfile = useUserProfile(ct.session.userId);

  const allRooms = useAtomValue(allRoomsAtom);
  const mDirects = useAtomValue(mDirectAtom);
  const spaceRooms = useObservableValue(ct.spaceRooms);
  const roomToType = useObservableValue(ct.roomToType);
  const directRooms = useDirectRooms();

  const getRoomHeroes = useRoomHeroes();
  const getRoomName = useGetRoomName(getRoomHeroes);
  const getRoomAvatar = useGetRoomAvatar(getRoomHeroes);

  const roomToLatestEvent = useRoomsLatestEvent(allRooms);
  const roomToNotifications = useRoomsNotifications(allRooms, roomToNotificationsAtom);
  const unreadRooms = useRoomsUnread(allRooms, unreadRoomsAtom);

  const byActivity = useMemo(
    () => factoryRoomIdByActivity(activityTsScope(ct, roomToLatestEvent)),
    [ct, roomToLatestEvent]
  );

  const textRooms = useMemo(
    () =>
      allRooms.filter(
        (roomId) =>
          !spaceRooms.has(roomId) && !mDirects.has(roomId) && !isCallRoom(roomToType.get(roomId))
      ),
    [allRooms, spaceRooms, mDirects, roomToType]
  );
  const recentChannels = useMemo(
    () => [...textRooms].sort(byActivity).slice(0, MAX_CHANNELS),
    [textRooms, byActivity]
  );
  const recentChats = useMemo(
    () => [...directRooms].sort(byActivity).slice(0, MAX_CHATS),
    [directRooms, byActivity]
  );

  const voiceCandidates = useMemo(
    () => allRooms.filter((roomId) => !mDirects.has(roomId)),
    [allRooms, mDirects]
  );
  const activeCalls = useActiveCallRooms(voiceCandidates);
  const voiceList = useMemo(
    () =>
      Array.from(activeCalls.entries()).map(([roomId, members]) => ({
        roomId,
        userIds: Array.from(new Set(members.map((m) => m.userId))),
      })),
    [activeCalls]
  );
  const userToVoiceRoom = useMemo(() => {
    const map = new Map<string, string>();
    voiceList.forEach(({ roomId, userIds }) => userIds.forEach((u) => map.set(u, roomId)));
    return map;
  }, [voiceList]);

  const mentions = useMemo(
    () =>
      allRooms
        .filter((roomId) => getRoomTotalNotifications(roomToNotifications.get(roomId)).highlight)
        .sort(byActivity)
        .slice(0, MAX_MENTIONS),
    [allRooms, roomToNotifications, byActivity]
  );

  const invites = useInviteRooms().value ?? [];

  const presence = useAllPresence();
  const online = useMemo(() => {
    if (!presence) return [];
    return Array.from(presence.entries())
      .filter(([userId, p]) => p === 'online' && userId !== ct.session.userId)
      .map(([userId]) => userId)
      .sort((a, b) => Number(userToVoiceRoom.has(b)) - Number(userToVoiceRoom.has(a)));
  }, [presence, ct, userToVoiceRoom]);

  const hasNew = (roomId: string) =>
    unreadRooms.has(roomId) || getRoomTotalNotifications(roomToNotifications.get(roomId)).count > 0;
  const unreadChannelCount = textRooms.filter(hasNew).length;
  const unreadChatCount = directRooms.filter(hasNew).length;

  const summaryParts = [
    unreadChannelCount > 0 &&
      t('{{count}} channels with new messages', { count: unreadChannelCount }),
    unreadChatCount > 0 && t('{{count}} unread chats', { count: unreadChatCount }),
    invites.length > 0 && t('{{count}} invites', { count: invites.length }),
  ].filter(Boolean);
  const summary = summaryParts.length > 0 ? summaryParts.join(' · ') : t('You are all caught up.');

  const getCounts = (roomId: string) => {
    const total = getRoomTotalNotifications(roomToNotifications.get(roomId), true);
    return {
      unreadCount: total.count,
      highlight: total.highlight,
      unread: unreadRooms.has(roomId),
    };
  };

  const openRoom = (roomId: string) => {
    navigateRoom(roomId);
  };

  const displayName = ownProfile?.displayName ?? ct.session.userId;

  return (
    <Page>
      <Box grow="Yes" style={{ position: 'relative' }}>
        <Scroll hideTrack visibility="Hover">
          <PageContent>
            <Box
              direction="Column"
              gap="600"
              style={{ maxWidth: toRem(1120), margin: '0 auto', width: '100%' }}
            >
              <Box wrap="Wrap" alignItems="End" gap="400">
                <Box direction="Column" gap="100" grow="Yes" style={{ flexBasis: toRem(320) }}>
                  <Text as="h1" size="H2">
                    {t('Welcome back, {{name}}', { name: displayName })}
                  </Text>
                  <Text size="T300" priority="300">
                    {summary}
                  </Text>
                </Box>
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  style={{
                    ...plainButtonStyle,
                    flex: `0 1 ${toRem(380)}`,
                    padding: `${config.space.S300} ${config.space.S400}`,
                  }}
                >
                  <Box alignItems="Center" gap="200">
                    <Icon size="200" src={Icons.Search} />
                    <Text size="T300" priority="300" style={{ flexGrow: 1 }} truncate>
                      {t('Find a channel, chat or person…')}
                    </Text>
                    <Text size="T200" priority="300">
                      Ctrl K
                    </Text>
                  </Box>
                </button>
              </Box>

              {voiceList.length > 0 && (
                <Box as="section" direction="Column" gap="300" aria-labelledby="home-voice">
                  <SectionTitle id="home-voice">{t('Active in voice channels')}</SectionTitle>
                  <Box
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(auto-fill, minmax(${toRem(300)}, 1fr))`,
                      gap: config.space.S300,
                    }}
                  >
                    {voiceList.map(({ roomId, userIds }) => (
                      <VoiceCard
                        key={roomId}
                        roomId={roomId}
                        userIds={userIds}
                        getRoomName={getRoomName}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              <Box wrap="Wrap" gap="600" alignItems="Start">
                <Box
                  direction="Column"
                  gap="600"
                  style={{ flex: `999 1 ${toRem(520)}`, minWidth: 0 }}
                >
                  <Box as="section" direction="Column" gap="300" aria-labelledby="home-channels">
                    <SectionTitle id="home-channels">{t('Recently visited channels')}</SectionTitle>
                    {recentChannels.length === 0 ? (
                      <Box
                        direction="Column"
                        gap="200"
                        alignItems="Start"
                        style={{ ...cardStyle, padding: config.space.S400 }}
                      >
                        <Text size="T300" priority="300">
                          {t('You have not joined any channels yet.')}
                        </Text>
                        <Button size="300" onClick={() => navigate(getHomeCreatePath())}>
                          <Text size="B300">{t('Create Room')}</Text>
                        </Button>
                      </Box>
                    ) : (
                      <Box
                        style={{
                          display: 'grid',
                          gridTemplateColumns: `repeat(auto-fill, minmax(${toRem(230)}, 1fr))`,
                          gap: config.space.S300,
                        }}
                      >
                        {recentChannels.map((roomId) => (
                          <ChannelCard
                            key={roomId}
                            roomId={roomId}
                            latest={roomToLatestEvent.get(roomId)}
                            {...getCounts(roomId)}
                            getRoomName={getRoomName}
                            getRoomAvatar={getRoomAvatar}
                            onOpen={openRoom}
                          />
                        ))}
                      </Box>
                    )}
                  </Box>

                  <Box as="section" direction="Column" gap="300" aria-labelledby="home-chats">
                    <SectionTitle id="home-chats">{t('Recent chats')}</SectionTitle>
                    {recentChats.length === 0 ? (
                      <Box style={{ ...cardStyle, padding: config.space.S400 }}>
                        <Text size="T300" priority="300">
                          {t('No direct messages yet.')}
                        </Text>
                      </Box>
                    ) : (
                      <Box direction="Column" style={{ ...cardStyle, overflow: 'hidden' }}>
                        {recentChats.map((roomId, index) => (
                          <ChatRow
                            key={roomId}
                            roomId={roomId}
                            latest={roomToLatestEvent.get(roomId)}
                            {...getCounts(roomId)}
                            getRoomName={getRoomName}
                            getRoomAvatar={getRoomAvatar}
                            onOpen={openRoom}
                            last={index === recentChats.length - 1}
                          />
                        ))}
                      </Box>
                    )}
                  </Box>
                </Box>

                <Box
                  direction="Column"
                  gap="600"
                  style={{ flex: `1 1 ${toRem(280)}`, minWidth: 0 }}
                >
                  {invites.length > 0 && (
                    <Box as="section" direction="Column" gap="300" aria-labelledby="home-invites">
                      <SectionTitle
                        id="home-invites"
                        after={
                          invites.length > MAX_INVITES && (
                            <Button
                              size="300"
                              variant="Secondary"
                              fill="None"
                              onClick={() => navigate(getInboxInvitesPath())}
                            >
                              <Text size="B300">{t('Show all')}</Text>
                            </Button>
                          )
                        }
                      >
                        {t('Invites')}
                      </SectionTitle>
                      {invites.slice(0, MAX_INVITES).map((invite) => (
                        <InviteCard key={invite.roomId} invite={invite} />
                      ))}
                    </Box>
                  )}

                  <Box as="section" direction="Column" gap="300" aria-labelledby="home-mentions">
                    <SectionTitle
                      id="home-mentions"
                      after={
                        <Button
                          size="300"
                          variant="Secondary"
                          fill="None"
                          onClick={() => navigate(getInboxNotificationsPath())}
                        >
                          <Text size="B300">{t('Show all')}</Text>
                        </Button>
                      }
                    >
                      {t('Mentions')}
                    </SectionTitle>
                    {mentions.length === 0 ? (
                      <Box style={{ ...cardStyle, padding: config.space.S400 }}>
                        <Text size="T300" priority="300">
                          {t('No new mentions.')}
                        </Text>
                      </Box>
                    ) : (
                      mentions.map((roomId) => (
                        <button
                          className={css.HoverCard}
                          key={roomId}
                          type="button"
                          onClick={() => openRoom(roomId)}
                          style={{ ...plainButtonStyle, padding: config.space.S300 }}
                        >
                          <Box alignItems="Center" gap="200">
                            <Icon size="100" src={Icons.Mention} />
                            <Box direction="Column" grow="Yes" style={{ minWidth: 0 }}>
                              <Text size="T300" truncate>
                                <b>{getRoomName(roomId) ?? roomId}</b>
                              </Text>
                              <MessagePreview
                                roomId={roomId}
                                event={roomToLatestEvent.get(roomId)}
                              />
                            </Box>
                            <UnreadBadge
                              highlight
                              count={
                                roomToNotifications.get(roomId)?.highlight_count ??
                                getRoomTotalNotifications(roomToNotifications.get(roomId)).count
                              }
                            />
                          </Box>
                        </button>
                      ))
                    )}
                  </Box>

                  <Box as="section" direction="Column" gap="300" aria-labelledby="home-online">
                    <SectionTitle id="home-online">
                      {t('Online')} · {online.length}
                    </SectionTitle>
                    <Box direction="Column" style={{ ...cardStyle, padding: config.space.S100 }}>
                      {online.length === 0 ? (
                        <Box style={{ padding: config.space.S300 }}>
                          <Text size="T300" priority="300">
                            {t('Nobody is online right now.')}
                          </Text>
                        </Box>
                      ) : (
                        online.slice(0, MAX_ONLINE).map((userId) => {
                          const voiceRoom = userToVoiceRoom.get(userId);
                          return (
                            <OnlineRow
                              key={userId}
                              userId={userId}
                              status={
                                voiceRoom
                                  ? t('In voice channel {{name}}', {
                                      name: getRoomName(voiceRoom) ?? '',
                                    })
                                  : t('Online')
                              }
                            />
                          );
                        })
                      )}
                    </Box>
                  </Box>
                </Box>
              </Box>
            </Box>
          </PageContent>
        </Scroll>
      </Box>
    </Page>
  );
}
