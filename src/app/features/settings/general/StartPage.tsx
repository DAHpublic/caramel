import React, { MouseEventHandler, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  Icon,
  Icons,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Scroll,
  Text,
  config,
  toRem,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { useAtomValue } from 'jotai';
import { SequenceCard } from '../../../components/sequence-card';
import { SettingTile } from '../../../components/setting-tile';
import { SequenceCardStyle } from '../styles.css';
import { useSetting } from '../../../state/hooks/settings';
import { StartPage as StartPageMode } from '../../../state/settings';
import { useClient } from '../../../hooks/useClient';
import { allRoomsAtom } from '../../../state/room-list/roomList';
import { mDirectAtom } from '../../../state/mDirectList';
import { roomToParentsAtom } from '../../../state/room/roomToParents';
import {
  useOrphanSpaces,
  useRecursiveChildRoomScopeFactory,
  useSpaceChildren,
} from '../../../state/hooks/roomList';
import { useObservableValue } from '../../../hooks/useObservableValue';
import { useRoomHeroes } from '../../../hooks/storage/useRoomHeros';
import { useGetRoomName } from '../../../hooks/storage/useGetRoomName';
import { isCallRoom } from '../../../utils/room';
import { stopPropagation } from '../../../utils/keyboard';
import { t } from '../../../i18n';

const MODE_OPTIONS: { value: StartPageMode; label: () => string }[] = [
  { value: 'overview', label: () => t('Overview') },
  { value: 'last', label: () => t('Last opened channel') },
  { value: 'room', label: () => t('Fixed channel') },
];

type PickerItem = { id: string; name: string };

function Picker({
  label,
  placeholder,
  items,
  selectedId,
  onSelect,
}: {
  label: string;
  placeholder: string;
  items: PickerItem[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const [menuCords, setMenuCords] = useState<RectCords>();
  const selected = items.find((i) => i.id === selectedId);

  const handleMenu: MouseEventHandler<HTMLButtonElement> = (evt) => {
    setMenuCords(evt.currentTarget.getBoundingClientRect());
  };

  return (
    <>
      <Button
        size="300"
        variant="Secondary"
        outlined
        fill="Soft"
        radii="300"
        aria-label={label}
        disabled={items.length === 0}
        after={<Icon size="300" src={Icons.ChevronBottom} />}
        onClick={handleMenu}
      >
        <Text size="T300" truncate>
          {selected?.name ?? placeholder}
        </Text>
      </Button>
      <PopOut
        anchor={menuCords}
        offset={5}
        position="Bottom"
        align="End"
        content={
          <FocusTrap
            focusTrapOptions={{
              initialFocus: false,
              onDeactivate: () => setMenuCords(undefined),
              clickOutsideDeactivates: true,
              isKeyForward: (evt: KeyboardEvent) => evt.key === 'ArrowDown',
              isKeyBackward: (evt: KeyboardEvent) => evt.key === 'ArrowUp',
              escapeDeactivates: stopPropagation,
            }}
          >
            <Menu style={{ maxHeight: toRem(320), display: 'flex' }}>
              <Scroll size="300" hideTrack>
                <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
                  {items.map((item) => (
                    <MenuItem
                      key={item.id}
                      size="300"
                      radii="300"
                      variant={item.id === selectedId ? 'Primary' : 'Surface'}
                      onClick={() => {
                        onSelect(item.id);
                        setMenuCords(undefined);
                      }}
                    >
                      <Text size="T300" truncate>
                        {item.name}
                      </Text>
                    </MenuItem>
                  ))}
                </Box>
              </Scroll>
            </Menu>
          </FocusTrap>
        }
      />
    </>
  );
}

function StartRoomPicker() {
  const ct = useClient();
  const [startRoom, setStartRoom] = useSetting('startRoom');
  const roomToParents = useAtomValue(roomToParentsAtom);
  const mDirects = useAtomValue(mDirectAtom);
  const roomToType = useObservableValue(ct.roomToType);
  const getRoomName = useGetRoomName(useRoomHeroes());

  const spaces = useOrphanSpaces(ct, allRoomsAtom, roomToParents);
  const spaceId = startRoom?.spaceId;
  const children = useSpaceChildren(
    allRoomsAtom,
    spaceId ?? '',
    useRecursiveChildRoomScopeFactory(ct, mDirects, roomToParents)
  );

  const spaceItems = useMemo(
    () =>
      spaces
        .map((id) => ({ id, name: getRoomName(id) ?? id }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [spaces, getRoomName]
  );
  const channelItems = useMemo(
    () =>
      (spaceId ? children : [])
        .filter((id) => !isCallRoom(roomToType.get(id)))
        .map((id) => ({ id, name: `# ${getRoomName(id) ?? id}` }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [spaceId, children, roomToType, getRoomName]
  );

  return (
    <>
      <SettingTile
        title={t('Server')}
        after={
          <Picker
            label={t('Server')}
            placeholder={t('Choose server')}
            items={spaceItems}
            selectedId={spaceId}
            onSelect={(id) =>
              setStartRoom(id === spaceId ? startRoom : { spaceId: id, roomId: '' })
            }
          />
        }
      />
      <SettingTile
        title={t('Channel')}
        after={
          <Picker
            label={t('Channel')}
            placeholder={t('Choose channel')}
            items={channelItems}
            selectedId={startRoom?.roomId}
            onSelect={(id) => spaceId && setStartRoom({ spaceId, roomId: id })}
          />
        }
      />
      {spaceId && !startRoom?.roomId && (
        <Text size="T200" priority="300">
          {t('Until a channel is chosen, Caramel opens the last opened channel.')}
        </Text>
      )}
    </>
  );
}

export function StartPage() {
  const [startPage, setStartPage] = useSetting('startPage');
  const mode: StartPageMode = startPage ?? 'overview';

  return (
    <Box direction="Column" gap="100">
      <Text size="L400">{t('Start Page')}</Text>
      <SequenceCard className={SequenceCardStyle} variant="SurfaceVariant" direction="Column">
        <SettingTile
          title={t('When Caramel starts, open')}
          description={t(
            'Choose a fixed channel to open a specific server and channel on every start.'
          )}
        />
        <Box gap="200" wrap="Wrap" role="radiogroup" aria-label={t('Start Page')}>
          {MODE_OPTIONS.map((option) => {
            const selected = option.value === mode;
            return (
              <Chip
                key={option.value}
                role="radio"
                aria-checked={selected}
                variant={selected ? 'Primary' : 'Secondary'}
                outlined={selected}
                radii="Pill"
                size="500"
                before={selected ? <Icon size="100" src={Icons.Check} /> : undefined}
                onClick={() => setStartPage(option.value)}
              >
                <Text size="B300">{option.label()}</Text>
              </Chip>
            );
          })}
        </Box>
        {mode === 'room' && <StartRoomPicker />}
      </SequenceCard>
    </Box>
  );
}
