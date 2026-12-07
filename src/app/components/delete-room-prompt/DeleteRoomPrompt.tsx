import React, { useCallback, useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';
import { useNavigate } from 'react-router-dom';
import FocusTrap from 'focus-trap-react';
import {
  Dialog,
  Overlay,
  OverlayCenter,
  OverlayBackdrop,
  Header,
  config,
  Box,
  Text,
  IconButton,
  Icon,
  Icons,
  color,
  Button,
  Spinner,
  Input,
} from 'folds';
import { AsyncStatus, useAsyncCallback } from '../../hooks/useAsyncCallback';
import { stopPropagation } from '../../utils/keyboard';
import { useClient } from '../../hooks/useClient';
import { useAlive } from '../../hooks/useAlive';
import { DeleteProgress, DeleteResult, deleteRoomForEveryone } from '../../utils/deleteRoom';
import { useSelectedRoom } from '../../hooks/router/useSelectedRoom';
import { useSelectedSpace } from '../../hooks/router/useSelectedSpace';
import { getHomePath, getSpacePath } from '../../pages/pathUtils';
import { t } from '../../i18n';
import {
  DeleteRoomKind,
  DeleteRoomPromptState,
  deleteRoomPromptAtom,
} from '../../state/deleteRoomPrompt';

type DeleteRoomPromptProps = DeleteRoomPromptState & {
  onDone: (result: DeleteResult) => void;
  onCancel: () => void;
};

const TITLES: Record<DeleteRoomKind, string> = {
  channel: 'Delete Channel',
  category: 'Delete Category',
  server: 'Delete Server',
};

/**
 * Caramel: confirm and run "delete for everyone" of a channel, category or
 * server. Only shown to admins. Servers and categories need their name typed
 * in, because all channels inside are deleted too.
 */
export function DeleteRoomPrompt({
  roomId,
  kind,
  parentIds,
  selectedRoom,
  selectedSpace,
  onDone,
  onCancel,
}: DeleteRoomPromptProps) {
  const ct = useClient();
  const alive = useAlive();
  const name = ct.roomToName.read.get(roomId) ?? roomId;
  const needsTypedName = kind !== 'channel';
  const [typedName, setTypedName] = useState('');
  const [progress, setProgress] = useState<DeleteProgress>();
  const [result, setResult] = useState<DeleteResult>();
  const navigate = useNavigate();

  // Don't leave the user looking at a room that no longer exists.
  const navigateAway = (res: DeleteResult) => {
    const deleted = new Set(res.deleted);
    if (selectedSpace && deleted.has(selectedSpace)) {
      navigate(getHomePath());
    } else if (selectedRoom && deleted.has(selectedRoom)) {
      navigate(selectedSpace ? getSpacePath(selectedSpace) : getHomePath());
    }
  };

  const [deleteState, runDelete] = useAsyncCallback<DeleteResult, Error, []>(
    useCallback(
      () =>
        deleteRoomForEveryone(ct, roomId, {
          parentIds,
          reason: t('This channel was deleted.'),
          onProgress: (p) => {
            if (alive()) setProgress(p);
          },
        }),
      [ct, roomId, parentIds, alive]
    )
  );

  const busy = deleteState.status === AsyncStatus.Loading;
  const confirmed = !needsTypedName || typedName.trim() === name.trim();

  const handleDelete = () => {
    if (busy || !confirmed) return;
    runDelete()
      .then((res) => {
        navigateAway(res);
        if (!alive()) return;
        if (res.skipped.length > 0 || res.remainingMembers.length > 0) {
          // Something stayed behind: tell the admin before closing.
          setResult(res);
          return;
        }
        onDone(res);
      })
      .catch(() => undefined); // error is shown from deleteState
  };

  let progressText: string | undefined;
  if (busy && progress?.phase === 'collect') progressText = t('Collecting channels...');
  if (busy && progress?.phase === 'delete') {
    progressText = t('Deleting {{done}} of {{total}}: {{name}}', {
      done: progress.done + 1,
      total: progress.total,
      name: progress.name,
    });
  }

  let description: string;
  if (kind === 'channel') {
    description = t(
      'The channel will be removed from the server for everyone. All members are removed from it and nobody can join it again. Its messages will no longer be reachable. This cannot be undone.'
    );
  } else if (kind === 'category') {
    description = t(
      'The category and all channels in it will be deleted for everyone. All members are removed and nobody can join them again. This cannot be undone.'
    );
  } else {
    description = t(
      'The server with all its categories and channels will be deleted for everyone. All members are removed and nobody can join it again. This cannot be undone.'
    );
  }

  return (
    <Overlay open backdrop={<OverlayBackdrop />}>
      <OverlayCenter>
        <FocusTrap
          focusTrapOptions={{
            initialFocus: false,
            onDeactivate: busy ? undefined : onCancel,
            clickOutsideDeactivates: !busy,
            escapeDeactivates: stopPropagation,
          }}
        >
          <Dialog variant="Surface">
            <Header
              style={{
                padding: `0 ${config.space.S200} 0 ${config.space.S400}`,
                borderBottomWidth: config.borderWidth.B300,
              }}
              variant="Surface"
              size="500"
            >
              <Box grow="Yes">
                <Text size="H4">{t(TITLES[kind])}</Text>
              </Box>
              <IconButton size="300" onClick={onCancel} radii="300" disabled={busy}>
                <Icon src={Icons.Cross} />
              </IconButton>
            </Header>
            {result ? (
              <Box style={{ padding: config.space.S400 }} direction="Column" gap="400">
                <Box direction="Column" gap="200">
                  <Text priority="400">
                    {t('Deleted: {{count}}', { count: result.deleted.length })}
                  </Text>
                  {result.skipped.length > 0 && (
                    <Text size="T300" style={{ color: color.Warning.Main }}>
                      {t(
                        '{{count}} channels could not be deleted because you are not admin there. They were only removed from the server.',
                        { count: result.skipped.length }
                      )}
                    </Text>
                  )}
                  {result.remainingMembers.length > 0 && (
                    <Text size="T300" style={{ color: color.Warning.Main }}>
                      {t(
                        'These members have the same rights as you and could not be removed: {{members}}',
                        { members: result.remainingMembers.join(', ') }
                      )}
                    </Text>
                  )}
                </Box>
                <Button variant="Secondary" onClick={() => onDone(result)}>
                  <Text size="B400">{t('Close')}</Text>
                </Button>
              </Box>
            ) : (
              <Box
                as="form"
                style={{ padding: config.space.S400 }}
                direction="Column"
                gap="400"
                onSubmit={(evt: React.FormEvent) => {
                  evt.preventDefault();
                  handleDelete();
                }}
              >
                <Box direction="Column" gap="200">
                  <Text priority="400">{t('Really delete "{{name}}"?', { name })}</Text>
                  <Text size="T300" priority="300">
                    {description}
                  </Text>
                </Box>
                {needsTypedName && (
                  <Box direction="Column" gap="100">
                    <Text size="L400">{t('Type the name to confirm')}</Text>
                    <Input
                      value={typedName}
                      onChange={(evt) => setTypedName(evt.currentTarget.value)}
                      placeholder={name}
                      variant="Background"
                      size="400"
                      radii="300"
                      autoFocus
                      readOnly={busy}
                    />
                  </Box>
                )}
                {deleteState.status === AsyncStatus.Error && (
                  <Text style={{ color: color.Critical.Main }} size="T300">
                    {t('Failed to delete!')} {deleteState.error.message}
                  </Text>
                )}
                {progressText && (
                  <Text size="T300" priority="300">
                    {progressText}
                  </Text>
                )}
                <Button
                  type="submit"
                  variant="Critical"
                  before={busy ? <Spinner fill="Solid" variant="Critical" size="200" /> : undefined}
                  disabled={!confirmed}
                  aria-disabled={busy || !confirmed}
                >
                  <Text size="B400">{busy ? t('Deleting...') : t('Delete for everyone')}</Text>
                </Button>
              </Box>
            )}
          </Dialog>
        </FocusTrap>
      </OverlayCenter>
    </Overlay>
  );
}

/** Open the delete dialog for a room; call from inside the client routes. */
export const useOpenDeleteRoomPrompt = () => {
  const setState = useSetAtom(deleteRoomPromptAtom);
  const selectedRoom = useSelectedRoom();
  const selectedSpace = useSelectedSpace();
  return useCallback(
    (roomId: string, kind: DeleteRoomKind, parentIds?: string[]) =>
      setState({ roomId, kind, parentIds, selectedRoom, selectedSpace }),
    [setState, selectedRoom, selectedSpace]
  );
};

export function DeleteRoomPromptRenderer() {
  const [state, setState] = useAtom(deleteRoomPromptAtom);
  if (!state) return null;
  const close = () => setState(undefined);
  return <DeleteRoomPrompt key={state.roomId} {...state} onDone={close} onCancel={close} />;
}
