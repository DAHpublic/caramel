import React, { MouseEventHandler, forwardRef, useState } from 'react';
import {
  Box,
  Icon,
  IconButton,
  Icons,
  Line,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Text,
  TooltipProvider,
  Tooltip,
  config,
  toRem,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { NavCategoryHeader } from '../../../components/nav';
import { RoomNavCategoryButton } from '../../../features/room-nav';
import { useCanManageSpaceChildren } from '../../../hooks/useCanManageSpaceChildren';
import { useOpenCreateRoomModal } from '../../../state/hooks/createRoomModal';
import { useOpenCreateSpaceModal } from '../../../state/hooks/createSpaceModal';
import { useOpenSpaceSettings } from '../../../state/hooks/spaceSettings';
import { CreateRoomType } from '../../../components/create-room/types';
import { stopPropagation } from '../../../utils/keyboard';
import { t } from '../../../i18n';
import { useIsRoomAdmin } from '../../../hooks/useIsRoomAdmin';
import { useOpenDeleteRoomPrompt } from '../../../components/delete-room-prompt';

type CategoryMenuProps = {
  rootSpaceId: string;
  categoryId: string;
  canManage: boolean;
  canManageRoot: boolean;
  requestClose: () => void;
};
// forwardRef: FocusTrap needs the menu's DOM node, otherwise it never activates
// and the menu doesn't close on outside click / Escape.
const CategoryMenu = forwardRef<HTMLDivElement, CategoryMenuProps>(
  ({ rootSpaceId, categoryId, canManage, canManageRoot, requestClose }, ref) => {
    const openCreateRoomModal = useOpenCreateRoomModal();
    const openCreateSpaceModal = useOpenCreateSpaceModal();
    const openSpaceSettings = useOpenSpaceSettings();
    const isRoot = categoryId === rootSpaceId;
    // Caramel: admins of the server and the category may delete the category.
    const isRootAdmin = useIsRoomAdmin(rootSpaceId);
    const isCategoryAdmin = useIsRoomAdmin(categoryId);
    const canDelete = !isRoot && isRootAdmin && isCategoryAdmin;
    const openDeleteRoomPrompt = useOpenDeleteRoomPrompt();

    const handleCreateChannel = (type: CreateRoomType) => {
      openCreateRoomModal(categoryId, type);
      requestClose();
    };
    const handleCreateCategory = () => {
      openCreateSpaceModal(rootSpaceId);
      requestClose();
    };
    const handleEdit = () => {
      openSpaceSettings(categoryId, isRoot ? undefined : rootSpaceId);
      requestClose();
    };

    return (
      <Menu ref={ref} style={{ maxWidth: toRem(200), width: '100vw' }}>
        <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
          <MenuItem
            size="300"
            radii="300"
            variant="Primary"
            fill="None"
            disabled={!canManage}
            onClick={() => handleCreateChannel(CreateRoomType.TextRoom)}
            after={<Icon size="100" src={Icons.Hash} />}
          >
            <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
              {t('Create Text Channel')}
            </Text>
          </MenuItem>
          <MenuItem
            size="300"
            radii="300"
            variant="Primary"
            fill="None"
            disabled={!canManage}
            onClick={() => handleCreateChannel(CreateRoomType.VoiceRoom)}
            after={<Icon size="100" src={Icons.VolumeHigh} />}
          >
            <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
              {t('Create Voice Channel')}
            </Text>
          </MenuItem>
          <MenuItem
            size="300"
            radii="300"
            fill="None"
            disabled={!canManageRoot}
            onClick={handleCreateCategory}
            after={<Icon size="100" src={Icons.Category} />}
          >
            <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
              {t('Create Category')}
            </Text>
          </MenuItem>
        </Box>
        {!isRoot && (
          <>
            <Line variant="Surface" size="300" />
            <Box direction="Column" gap="100" style={{ padding: config.space.S100 }}>
              <MenuItem
                size="300"
                radii="300"
                fill="None"
                onClick={handleEdit}
                after={<Icon size="100" src={Icons.Setting} />}
              >
                <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                  {t('Edit Category')}
                </Text>
              </MenuItem>
              {canDelete && (
                <MenuItem
                  size="300"
                  radii="300"
                  variant="Critical"
                  fill="None"
                  onClick={() => {
                    openDeleteRoomPrompt(categoryId, 'category', [rootSpaceId]);
                    requestClose();
                  }}
                  after={<Icon size="100" src={Icons.Delete} />}
                >
                  <Text style={{ flexGrow: 1 }} as="span" size="T300" truncate>
                    {t('Delete Category')}
                  </Text>
                </MenuItem>
              )}
            </Box>
          </>
        )}
      </Menu>
    );
  }
);

type SpaceCategoryHeaderProps = {
  rootSpaceId: string;
  categoryId: string;
  name: string;
  closed: boolean;
  onToggle: MouseEventHandler<HTMLButtonElement>;
  'data-category-id': string;
};

/**
 * Caramel: Discord-like category header with a "+" to create a channel right
 * inside this category and a right-click menu for channels/categories.
 */
export function SpaceCategoryHeader({
  rootSpaceId,
  categoryId,
  name,
  closed,
  onToggle,
  'data-category-id': dataCategoryId,
}: SpaceCategoryHeaderProps) {
  const canManage = useCanManageSpaceChildren(categoryId);
  const canManageRoot = useCanManageSpaceChildren(rootSpaceId);
  const openCreateRoomModal = useOpenCreateRoomModal();
  const [menuAnchor, setMenuAnchor] = useState<RectCords>();

  const handleContextMenu: MouseEventHandler<HTMLElement> = (evt) => {
    if (!canManage && !canManageRoot) return;
    evt.preventDefault();
    setMenuAnchor({ x: evt.clientX, y: evt.clientY, width: 0, height: 0 });
  };

  return (
    <NavCategoryHeader onContextMenu={handleContextMenu}>
      <RoomNavCategoryButton data-category-id={dataCategoryId} onClick={onToggle} closed={closed}>
        {name}
      </RoomNavCategoryButton>
      {canManage && (
        <TooltipProvider
          position="Top"
          offset={4}
          tooltip={
            <Tooltip>
              <Text size="T200">{t('Create Channel')}</Text>
            </Tooltip>
          }
        >
          {(triggerRef) => (
            <IconButton
              ref={triggerRef}
              size="300"
              radii="300"
              variant="Background"
              aria-label={`Create channel in ${name}`}
              onClick={() => openCreateRoomModal(categoryId, CreateRoomType.TextRoom)}
            >
              <Icon size="50" src={Icons.Plus} />
            </IconButton>
          )}
        </TooltipProvider>
      )}
      {menuAnchor && (
        <PopOut
          anchor={menuAnchor}
          position="Bottom"
          align="Start"
          offset={0}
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
              <CategoryMenu
                rootSpaceId={rootSpaceId}
                categoryId={categoryId}
                canManage={canManage}
                canManageRoot={canManageRoot}
                requestClose={() => setMenuAnchor(undefined)}
              />
            </FocusTrap>
          }
        />
      )}
    </NavCategoryHeader>
  );
}
