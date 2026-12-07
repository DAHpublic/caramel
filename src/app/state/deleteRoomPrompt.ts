import { atom } from 'jotai';

export type DeleteRoomKind = 'channel' | 'category' | 'server';

/**
 * Caramel: the open "delete channel/category/server" dialog. It is rendered
 * at the client root, because the sidebar row that opened it disappears while
 * the room is being deleted.
 */
export type DeleteRoomPromptState = {
  roomId: string;
  kind: DeleteRoomKind;
  /** Spaces the room should be unlinked from (e.g. the server it is shown in). */
  parentIds?: string[];
  /** Route when the dialog was opened, to navigate away from deleted rooms. */
  selectedRoom?: string;
  selectedSpace?: string;
};

export const deleteRoomPromptAtom = atom<DeleteRoomPromptState | undefined>(undefined);
