/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Discord-style list of the people sitting in a voice channel, shown right
below the channel in the channel list. Works for everyone who can see the
channel, also when you are not in the call yourself. Speaking indicators
are only known for the call you are in.
*/

import React from 'react';
import { Avatar, Box, Icon, Icons, Text } from 'folds';
import classNames from 'classnames';
import { UserAvatar } from '../../components/user-avatar';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useOpenUserRoomProfile } from '../../state/hooks/userRoomProfile';
import { getMouseEventCords } from '../../utils/dom';
import { useRoomMembers } from '../../hooks/useRoomMembers';
import { useClient } from '../../hooks/useClient';
import { mxcToHttp } from '../../../client/mxcToHttp';
import { useCallEmbed } from '../../hooks/useCallEmbed';
import { useCallSpeakers } from '../../hooks/useCallSpeakers';
import { CallEmbed } from '../../plugins/call';
import * as css from './VoiceChannelMembers.css';
import { t } from '../../i18n';

const NO_SPEAKERS = new Set<string>();

type MemberListProps = {
  roomId: string;
  users: string[];
  speakers: Set<string>;
};
function MemberList({ roomId, users, speakers }: MemberListProps) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const openUserProfile = useOpenUserRoomProfile();
  const membersAPI = useRoomMembers(roomId, users);

  return (
    <Box as="ul" direction="Column" className={css.VoiceMemberList} aria-label={t('In voice')}>
      {users.map((userId) => {
        const name = membersAPI.getName(userId);
        const avatarMxc = membersAPI.getAvatar(userId);
        const avatarUrl = avatarMxc
          ? mxcToHttp(ct.session.baseUrl, avatarMxc, useAuthentication).thumbnail({
              width: 48,
              height: 48,
              method: 'crop',
            })
          : undefined;
        const speaking = speakers.has(userId);

        return (
          <li key={userId}>
            <button
              type="button"
              className={css.VoiceMember}
              data-speaking={speaking}
              onClick={(evt) =>
                openUserProfile(
                  roomId,
                  undefined,
                  userId,
                  getMouseEventCords(evt.nativeEvent),
                  'Right'
                )
              }
            >
              <Avatar
                size="200"
                radii="Pill"
                className={classNames(css.VoiceMemberAvatar, speaking && css.Speaking)}
              >
                <UserAvatar
                  userId={userId}
                  src={avatarUrl}
                  alt={name}
                  renderFallback={() => <Icon size="50" src={Icons.User} filled />}
                />
              </Avatar>
              <Text as="span" size="T300" priority={speaking ? '500' : '300'} truncate>
                {name}
              </Text>
            </button>
          </li>
        );
      })}
    </Box>
  );
}

function MemberListWithSpeakers({
  callEmbed,
  roomId,
  users,
}: {
  callEmbed: CallEmbed;
  roomId: string;
  users: string[];
}) {
  const speakers = useCallSpeakers(callEmbed);
  return <MemberList roomId={roomId} users={users} speakers={speakers} />;
}

type VoiceChannelMembersProps = {
  roomId: string;
  users: string[];
};
export function VoiceChannelMembers({ roomId, users }: VoiceChannelMembersProps) {
  const callEmbed = useCallEmbed();
  if (users.length === 0) return null;

  if (callEmbed && callEmbed.roomId === roomId) {
    return <MemberListWithSpeakers callEmbed={callEmbed} roomId={roomId} users={users} />;
  }
  return <MemberList roomId={roomId} users={users} speakers={NO_SPEAKERS} />;
}
