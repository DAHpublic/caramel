/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { useState } from 'react';
import { Avatar, Box, Button, Icon, Icons, Text, as } from 'folds';
import { useAtomValue } from 'jotai';
import { timeDayMonthYear, timeHourMinute } from '../../utils/time';
import { useRoomNavigate } from '../../hooks/useRoomNavigate';
import { RoomAvatar, RoomIcon } from '../room-avatar';
import * as css from './RoomIntro.css';
import { nameInitials } from '../../utils/common';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useSetting } from '../../state/hooks/settings';
import { InviteUserPrompt } from '../invite-user-prompt';
import { useClient } from '../../hooks/useClient';
import { useRoom } from '../../hooks/useRoom';
import { mxcToHttp } from '../../../client/mxcToHttp';
import { useRoomTopic } from '../../hooks/storage/useRoomTopic';
import { useRoomStateEvent } from '../../hooks/storage/useRoomStateEvent';
import { StateEventType } from '../../../types/matrix/room';
import { useRoomMembersAPI } from '../../hooks/useRoomMembers';
import { mDirectAtom } from '../../state/mDirectList';
import { t } from '../../i18n';

export const RoomIntro = as<
  'div',
  {
    name: string;
    avatar?: string;
  }
>(({ name, avatar, ...props }, ref) => {
  const ct = useClient();
  const roomId = useRoom();
  const useAuthentication = useMediaAuthentication();
  const { navigateRoom } = useRoomNavigate();
  const [invitePrompt, setInvitePrompt] = useState(false);
  const { getName } = useRoomMembersAPI();

  const topic = useRoomTopic(roomId);
  const avatarHttpUrl = avatar
    ? mxcToHttp(ct.session.baseUrl, avatar, useAuthentication).url()
    : undefined;

  const createResult = useRoomStateEvent(roomId, StateEventType.RoomCreate, '');
  const event = createResult.value?.event;
  const content = event?.content;

  const ts = event?.origin_server_ts;
  const creatorId = event?.sender;
  const creatorName = creatorId && getName(creatorId);

  const prevRoomId =
    content &&
    'predecessor' in event.content &&
    typeof event.content.predecessor === 'object' &&
    event.content.predecessor &&
    'room_id' in event.content.predecessor &&
    event.content.predecessor.room_id;

  const [hour24Clock] = useSetting('hour24Clock');
  const roomType = ct.roomToType.read.get(roomId);
  const isDirect = useAtomValue(mDirectAtom).has(roomId);

  let description: string;
  if (typeof topic === 'string') description = topic;
  else if (isDirect)
    description = t('This is the beginning of your direct message history with {{name}}.', {
      name,
    });
  else description = t('This is the beginning of this channel.');

  return (
    <Box direction="Column" grow="Yes" gap="500" {...props} ref={ref}>
      <Box>
        {isDirect ? (
          <Avatar size="500">
            <RoomAvatar
              roomId={roomId}
              src={avatarHttpUrl ?? undefined}
              alt={name}
              renderFallback={() => <Text size="H2">{nameInitials(name)}</Text>}
            />
          </Avatar>
        ) : (
          // Caramel: Discord-like channel start, a big # (or speaker) in a circle.
          <span className={css.ChannelIntroIcon}>
            <RoomIcon size="500" roomType={roomType} />
          </span>
        )}
      </Box>
      <Box direction="Column" gap="300">
        <Box direction="Column" gap="100">
          <Text size="H2" priority="500">
            {isDirect ? name : t('Welcome to #{{name}}!', { name })}
          </Text>
          <Text size="T400" priority="400">
            {description}
          </Text>
          {!isDirect && creatorName && ts && (
            <Text size="T200" priority="300">
              {t('Created by')} <b>@{creatorName}</b>{' '}
              {t('on {{date}} at {{time}}', {
                date: timeDayMonthYear(ts),
                time: timeHourMinute(ts, hour24Clock),
              })}
            </Text>
          )}
        </Box>
        <Box gap="200" wrap="Wrap">
          {!isDirect && (
            <Button
              onClick={() => setInvitePrompt(true)}
              variant="Secondary"
              fill="Soft"
              size="300"
              radii="300"
              before={<Icon size="100" src={Icons.UserPlus} />}
            >
              <Text size="B300">{t('Invite Friends')}</Text>
            </Button>
          )}

          {invitePrompt && (
            <InviteUserPrompt roomId={roomId} requestClose={() => setInvitePrompt(false)} />
          )}
          {typeof prevRoomId === 'string' && (
            <Button
              onClick={() => navigateRoom(prevRoomId)}
              variant="Secondary"
              size="300"
              fill="Soft"
              radii="300"
            >
              <Text size="B300">{t('Open Old Room')}</Text>
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );
});
