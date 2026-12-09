/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import React, { ReactNode, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Avatar, Icon, Icons, IconSrc, Text } from 'folds';
import * as css from './MobileTabBar.css';
import { getDirectPath, getHomePath, getInboxPath } from '../../pages/pathUtils';
import { useDirectSelected } from '../../hooks/router/useDirectSelected';
import { useInboxSelected } from '../../hooks/router/useInbox';
import { useDirectRooms } from '../../pages/client/direct/useDirectRooms';
import {
  useRoomsNotifications,
  useRoomsTotalNotifications,
} from '../../state/hooks/roomNotifications';
import { roomToNotificationsAtom } from '../../state/room/roomToNotifications';
import { useClient } from '../../hooks/useClient';
import { useObservableValue } from '../../hooks/useObservableValue';
import { useUserProfile } from '../../hooks/useUserProfile';
import { useMediaAuthentication } from '../../hooks/useMediaAuthentication';
import { mxcToHttp } from '../../../client/mxcToHttp';
import { getMxIdLocalPart } from '../../utils/matrix';
import { UserAvatar } from '../../components/user-avatar';
import { nameInitials } from '../../utils/common';
import { Modal500 } from '../../components/Modal500';
import { Settings } from '../settings';
import { millify } from '../../plugins/millify';
import { t } from '../../i18n';

type TabProps = {
  label: string;
  icon: ReactNode;
  active?: boolean;
  count?: number;
  onClick: () => void;
};
function Tab({ label, icon, active, count, onClick }: TabProps) {
  return (
    <button
      type="button"
      className={css.Tab}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
    >
      <span className={css.TabIcon}>
        {icon}
        {!!count && count > 0 && <span className={css.TabDot}>{millify(count)}</span>}
      </span>
      <span className={css.TabLabel}>{label}</span>
    </button>
  );
}

const tabIcon = (src: IconSrc, filled?: boolean) => <Icon size="200" src={src} filled={filled} />;

/**
 * Caramel: bottom tab bar on phones, like the Discord app. Shown on the list
 * screens (server/channel list, DMs, inbox); an open channel keeps the full
 * height. "Server" goes back to the server and channel list.
 */
export function MobileTabBar() {
  const ct = useClient();
  const navigate = useNavigate();
  const useAuthentication = useMediaAuthentication();
  const directSelected = useDirectSelected();
  const inboxSelected = useInboxSelected();
  const [settings, setSettings] = useState(false);

  const directRooms = useDirectRooms();
  const directNotifications = useRoomsTotalNotifications(
    useRoomsNotifications(directRooms, roomToNotificationsAtom)
  );
  const inviteCount = useObservableValue(ct.rooms.invite).length;

  const { userId, baseUrl } = ct.session;
  const profile = useUserProfile(userId);
  const displayName = profile?.displayName ?? getMxIdLocalPart(userId) ?? userId;
  const avatarUrl = profile?.avatarUrl
    ? mxcToHttp(baseUrl, profile.avatarUrl, useAuthentication).thumbnail({
        width: 48,
        height: 48,
        method: 'crop',
      })
    : undefined;

  return (
    <nav className={css.TabBar} aria-label={t('Navigation')}>
      <Tab
        label={t('Servers')}
        icon={tabIcon(Icons.Home, !directSelected && !inboxSelected)}
        active={!directSelected && !inboxSelected}
        onClick={() => navigate(getHomePath())}
      />
      <Tab
        label={t('Messages')}
        icon={tabIcon(Icons.Message, directSelected)}
        active={directSelected}
        count={directNotifications?.count}
        onClick={() => navigate(getDirectPath())}
      />
      <Tab
        label={t('Inbox')}
        icon={tabIcon(Icons.Inbox, inboxSelected)}
        active={inboxSelected}
        count={inviteCount}
        onClick={() => navigate(getInboxPath())}
      />
      <Tab
        label={t('You')}
        icon={
          <Avatar className={css.TabAvatar} radii="Pill">
            <UserAvatar
              userId={userId}
              src={avatarUrl}
              alt={displayName}
              renderFallback={() => <Text size="L400">{nameInitials(displayName)}</Text>}
            />
          </Avatar>
        }
        active={settings}
        onClick={() => setSettings(true)}
      />
      {settings && (
        <Modal500 requestClose={() => setSettings(false)}>
          <Settings requestClose={() => setSettings(false)} />
        </Modal500>
      )}
    </nav>
  );
}
