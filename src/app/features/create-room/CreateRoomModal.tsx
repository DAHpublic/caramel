/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { useEffect, useState } from 'react';
import { useAtomValue } from 'jotai';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  config,
  Header,
  Icon,
  IconButton,
  Icons,
  Modal,
  Overlay,
  OverlayBackdrop,
  OverlayCenter,
  Scroll,
  Text,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { SpaceProvider } from '../../hooks/useSpace';
import { CreateRoomForm } from './CreateRoom';
import {
  useCloseCreateRoomModal,
  useCreateRoomModalState,
} from '../../state/hooks/createRoomModal';
import { CreateRoomModalState } from '../../state/createRoomModal';
import { stopPropagation } from '../../utils/keyboard';
import { allRoomsAtom } from '../../state/room-list/roomList';
import { roomToParentsAtom } from '../../state/room/roomToParents';
import { getAllParents } from '../../utils/room';
import { useSelectedSpace } from '../../hooks/router/useSelectedSpace';
import { useClient } from '../../hooks/useClient';
import { getSpaceRoomPath } from '../../pages/pathUtils';
import { useRoomHeroes } from '../../hooks/storage/useRoomHeros';
import { useGetRoomName } from '../../hooks/storage/useGetRoomName';
import { t } from '../../i18n';

// Caramel: how long we wait for the new channel to show up via sync before we
// just close the dialog without opening it.
const OPEN_NEW_ROOM_TIMEOUT = 8000;

type CreateRoomModalProps = {
  state: CreateRoomModalState;
};
function CreateRoomModal({ state }: CreateRoomModalProps) {
  const { spaceId } = state;
  const closeDialog = useCloseCreateRoomModal();
  const ct = useClient();
  const navigate = useNavigate();
  const selectedSpaceId = useSelectedSpace();
  const allRooms = useAtomValue(allRoomsAtom);
  const roomToParents = useAtomValue(roomToParentsAtom);
  const getRoomName = useGetRoomName(useRoomHeroes());
  const [createdRoomId, setCreatedRoomId] = useState<string>();

  const parentName = spaceId && spaceId !== selectedSpaceId ? getRoomName(spaceId) : undefined;

  // Caramel: open the new channel (like Discord) once it has arrived via sync
  // and is linked into the current server.
  useEffect(() => {
    if (!createdRoomId) return undefined;
    if (
      selectedSpaceId &&
      allRooms.includes(createdRoomId) &&
      getAllParents(roomToParents, createdRoomId).has(selectedSpaceId)
    ) {
      // Leave the current sync/storage write cycle before unmounting the
      // dialog and switching views; unmounting in the middle of it disposes
      // observables that the storage is still publishing to.
      const spaceIdOrAlias = ct.roomToAlias.read.get(selectedSpaceId) ?? selectedSpaceId;
      const timer = setTimeout(() => {
        navigate(getSpaceRoomPath(spaceIdOrAlias, createdRoomId));
        closeDialog();
      }, 300);
      return () => clearTimeout(timer);
    }
    const timeout = setTimeout(closeDialog, OPEN_NEW_ROOM_TIMEOUT);
    return () => clearTimeout(timeout);
  }, [createdRoomId, selectedSpaceId, allRooms, roomToParents, ct, navigate, closeDialog]);

  return (
    <SpaceProvider value={spaceId ?? null}>
      <Overlay open backdrop={<OverlayBackdrop />}>
        <OverlayCenter>
          <FocusTrap
            focusTrapOptions={{
              initialFocus: false,
              clickOutsideDeactivates: true,
              onDeactivate: closeDialog,
              escapeDeactivates: stopPropagation,
            }}
          >
            <Modal size="300" flexHeight>
              <Box direction="Column">
                <Header
                  size="500"
                  style={{
                    padding: config.space.S200,
                    paddingLeft: config.space.S400,
                  }}
                >
                  <Box grow="Yes" direction="Column">
                    <Text size="H4">{t('Create Channel')}</Text>
                    {parentName && (
                      <Text size="T200" priority="300" truncate>
                        in {parentName}
                      </Text>
                    )}
                  </Box>
                  <Box shrink="No">
                    <IconButton size="300" radii="300" onClick={closeDialog}>
                      <Icon src={Icons.Cross} />
                    </IconButton>
                  </Box>
                </Header>
                <Scroll size="300" hideTrack>
                  <Box
                    style={{
                      padding: config.space.S400,
                      paddingRight: config.space.S200,
                    }}
                    direction="Column"
                    gap="500"
                  >
                    <CreateRoomForm
                      spaceId={spaceId}
                      onCreate={setCreatedRoomId}
                      pending={!!createdRoomId}
                      serverId={selectedSpaceId}
                      defaultType={state.type}
                    />
                  </Box>
                </Scroll>
              </Box>
            </Modal>
          </FocusTrap>
        </OverlayCenter>
      </Overlay>
    </SpaceProvider>
  );
}

export function CreateRoomModalRenderer() {
  const state = useCreateRoomModalState();

  if (!state) return null;
  return <CreateRoomModal state={state} />;
}
