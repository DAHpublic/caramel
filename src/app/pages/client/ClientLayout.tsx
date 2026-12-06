/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { ReactNode } from 'react';
import { Box } from 'folds';
import { NotificationPermissionBanner } from '../../features/onboarding/NotificationPermissionBanner';
import { LastRoomTracker } from './LastRoomTracker';
import { SWIPE_SURFACE_ATTR, SwipeNavigation } from '../../features/mobile/SwipeNavigation';
import { InstallAppHint } from '../../features/mobile/InstallAppHint';
import { useSafeAreaBackground } from '../../features/mobile/SafeArea';
import { DrawerRoomTracker } from '../../features/mobile/mobileDrawer';

type ClientLayoutProps = {
  nav: ReactNode;
  children: ReactNode;
};
export function ClientLayout({ nav, children }: ClientLayoutProps) {
  useSafeAreaBackground();

  return (
    <Box grow="Yes" direction="Column">
      <LastRoomTracker />
      <DrawerRoomTracker />
      <SwipeNavigation />
      <NotificationPermissionBanner />
      <InstallAppHint />
      <Box grow="Yes" style={{ minHeight: 0 }} {...{ [SWIPE_SURFACE_ATTR]: true }}>
        <Box shrink="No">{nav}</Box>
        <Box grow="Yes">{children}</Box>
      </Box>
    </Box>
  );
}
