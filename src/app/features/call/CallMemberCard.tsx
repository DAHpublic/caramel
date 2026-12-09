/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { useState } from 'react';
import { Avatar, Box, Icon, Icons, Text } from 'folds';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { useOpenUserRoomProfile } from '../../state/hooks/userRoomProfile';
import { SequenceCard } from '../../components/sequence-card';
import { useRoom } from '../../hooks/useRoom';
import { UserAvatar } from '../../components/user-avatar';
import { getMouseEventCords } from '../../utils/dom';
import * as css from './styles.css';
import { CallMember } from '../../../client/call';
import { useClient } from '../../hooks/useClient';
import { useRoomMembersAPI } from '../../hooks/useRoomMembers';
import { mxcToHttp } from '../../../client/mxcToHttp';
import { t } from '../../i18n';

type CallMemberCardProps = {
  member: CallMember;
};
export function CallMemberCard({ member }: CallMemberCardProps) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const roomId = useRoom();
  const membersAPI = useRoomMembersAPI();

  const openUserProfile = useOpenUserRoomProfile();

  const { userId } = member;
  if (!userId) return null;

  const name = membersAPI.getName(member.userId);
  const avatarMxc = membersAPI.getAvatar(member.userId);
  const avatarUrl = avatarMxc
    ? mxcToHttp(ct.session.baseUrl, avatarMxc, useAuthentication).thumbnail({
        width: 96,
        height: 96,
      })
    : undefined;

  const audioOnly = member.intent === 'audio';

  return (
    <SequenceCard
      as="button"
      key={member.userId}
      className={css.CallMemberCard}
      variant="SurfaceVariant"
      radii="500"
      onClick={(evt: any) =>
        openUserProfile(roomId, undefined, userId, getMouseEventCords(evt.nativeEvent), 'Right')
      }
    >
      <Box grow="Yes" gap="300" alignItems="Center">
        <Avatar size="200" radii="400">
          <UserAvatar
            userId={userId}
            src={avatarUrl}
            alt={name}
            renderFallback={() => <Icon size="50" src={Icons.User} filled />}
          />
        </Avatar>
        <Box grow="Yes">
          <Text size="L400" truncate>
            {name}
          </Text>
        </Box>
        {audioOnly && <Icon src={Icons.VideoCameraMute} size="100" />}
      </Box>
    </SequenceCard>
  );
}

export function CallMemberRenderer({ members, max = 4 }: { members: CallMember[]; max?: number }) {
  const [viewMore, setViewMore] = useState(false);

  const truncatedMembers = viewMore ? members : members.slice(0, 4);
  const remaining = members.length - truncatedMembers.length;

  return (
    <>
      {truncatedMembers.map((member) => (
        <CallMemberCard key={member.userId} member={member} />
      ))}
      {members.length > max && (
        <SequenceCard
          as="button"
          className={css.CallMemberCard}
          variant="SurfaceVariant"
          radii="500"
          onClick={() => setViewMore(!viewMore)}
        >
          <Box grow="Yes" gap="300" alignItems="Center">
            {viewMore ? (
              <Text size="L400" truncate>
                {t('Collapse')}
              </Text>
            ) : (
              <Text size="L400" truncate>
                {remaining === 0 ? `+${remaining} Other` : `+${remaining} Others`}
              </Text>
            )}
          </Box>
          <Icon src={viewMore ? Icons.ChevronTop : Icons.ChevronBottom} size="100" />
        </SequenceCard>
      )}
    </>
  );
}

/**
 * Caramel: a big participant tile for the voice channel stage (Discord-like
 * grid). Shows the avatar large with the name below.
 */
export function CallMemberTile({ member }: CallMemberCardProps) {
  const ct = useClient();
  const useAuthentication = useMediaAuthentication();
  const roomId = useRoom();
  const membersAPI = useRoomMembersAPI();
  const openUserProfile = useOpenUserRoomProfile();

  const { userId } = member;
  if (!userId) return null;

  const name = membersAPI.getName(userId);
  const avatarMxc = membersAPI.getAvatar(userId);
  const avatarUrl = avatarMxc
    ? mxcToHttp(ct.session.baseUrl, avatarMxc, useAuthentication).thumbnail({
        width: 160,
        height: 160,
      })
    : undefined;

  return (
    <button
      type="button"
      className={css.CallMemberTile}
      onClick={(evt) =>
        openUserProfile(roomId, undefined, userId, getMouseEventCords(evt.nativeEvent), 'Right')
      }
    >
      <Avatar className={css.CallMemberTileAvatar} radii="Pill">
        <UserAvatar
          userId={userId}
          src={avatarUrl}
          alt={name}
          renderFallback={() => <Icon size="400" src={Icons.User} filled />}
        />
      </Avatar>
      <Text size="T300" truncate className={css.CallMemberTileName}>
        {name}
      </Text>
    </button>
  );
}

export function CallStage({ members }: { members: CallMember[] }) {
  const seen = new Set<string>();
  const unique = members.filter((m) => {
    if (!m.userId || seen.has(m.userId)) return false;
    seen.add(m.userId);
    return true;
  });
  return (
    <div className={css.CallStage}>
      {unique.map((member) => (
        <CallMemberTile key={member.userId} member={member} />
      ))}
    </div>
  );
}
