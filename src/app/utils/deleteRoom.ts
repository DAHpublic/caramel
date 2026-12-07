/*
 * Caramel: "delete" a channel, category or server.
 *
 * Matrix has no real delete for rooms: a room lives on as long as one member
 * is left in it. The closest a client can get (without the homeserver admin
 * API, which is not reachable from the web app) is what Element and Discord
 * bridges do too:
 *
 *   1. unlink it from its parent spaces (empty `m.space.child`),
 *   2. close it (join rule `invite`, hidden from the room directory, aliases
 *      removed so the name can be reused),
 *   3. remove every other member (kick, which also revokes invites),
 *   4. leave and forget it ourselves.
 *
 * Once nobody is left in the room, the homeserver may purge it. For a space,
 * its channels and categories are deleted first (children before parents),
 * as far as the user is an admin there.
 */
import { postJoin } from 'neurone/lib/api/matrix/client/v3/join';
import {
  getState,
  postForget,
  postKick,
  postLeave,
  putStateEvent,
} from 'neurone/lib/api/matrix/client/v3/rooms';
import { deleteRoom as deleteAlias, putListRoom } from 'neurone/lib/api/matrix/client/v3/directory';
import { parseMatrixResp } from 'neurone/lib/matrix-request';
import type { ClientContext } from '../../client/context';
import { deleteJoinRooms } from '../../client/syncWriter/utils';
import { getPowerLevels, readPowerLevel } from '../hooks/usePowerLevels';
import { creatorsSupported, isRoomId } from './matrix';
import { t } from '../i18n';

/** Power level from which Caramel treats someone as admin of a room/space. */
export const ADMIN_POWER_LEVEL = 100;

type RawStateEvent = {
  type: string;
  state_key: string;
  sender: string;
  content: Record<string, unknown>;
};

export class DeleteRoomError extends Error {
  status?: number;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms: number) =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

type Endpoint = Parameters<ClientContext['requestAuthJSON']>[0];

/** Send a request, retry on rate limit (429), throw on any other error. */
const request = async <T>(ct: ClientContext, endpoint: Endpoint, retries = 5): Promise<T> => {
  const response = await ct.requestAuthJSON(endpoint);
  const [err, data] = await parseMatrixResp<T>(response);
  if (err) {
    if (err.status === 429 && retries > 0) {
      const { retry_after_ms: retryAfter } = err.data as { retry_after_ms?: number };
      await sleep(typeof retryAfter === 'number' ? retryAfter : 2000);
      return request<T>(ct, endpoint, retries - 1);
    }
    throw new DeleteRoomError(
      err.data.error ?? err.data.errcode ?? `HTTP ${err.status}`,
      err.status
    );
  }
  return data as T;
};

const tryRequest = async (ct: ClientContext, endpoint: Endpoint): Promise<boolean> => {
  try {
    await request(ct, endpoint);
    return true;
  } catch {
    return false;
  }
};

const findState = (state: RawStateEvent[], type: string, stateKey = '') =>
  state.find((evt) => evt.type === type && evt.state_key === stateKey);

/** Whether `userId` is admin (creator or power level >= 100) in a room's state. */
export const isAdminInState = (state: RawStateEvent[], userId: string): boolean => {
  const create = findState(state, 'm.room.create');
  const version =
    typeof create?.content.room_version === 'string' ? create.content.room_version : '1';
  if (create && creatorsSupported(version)) {
    if (create.sender === userId) return true;
    const additional = create.content.additional_creators;
    if (Array.isArray(additional) && additional.includes(userId)) return true;
  }
  const plEvent = findState(state, 'm.room.power_levels');
  if (!plEvent) {
    // Without power levels the creator is the only one with full power.
    return create?.sender === userId;
  }
  const powerLevels = getPowerLevels({ event: plEvent } as Parameters<typeof getPowerLevels>[0]);
  return readPowerLevel.user(powerLevels, userId) >= ADMIN_POWER_LEVEL;
};

const isJoined = (state: RawStateEvent[], userId: string): boolean =>
  findState(state, 'm.room.member', userId)?.content.membership === 'join';

const isSpaceState = (state: RawStateEvent[]): boolean =>
  findState(state, 'm.room.create')?.content.type === 'm.space';

const getRoomState = async (ct: ClientContext, roomId: string) => {
  try {
    return await request<RawStateEvent[]>(ct, getState({ pathParams: { roomId } }));
  } catch {
    return undefined;
  }
};

type PlannedRoom = {
  roomId: string;
  name: string;
  state: RawStateEvent[];
  parents: Set<string>;
};

export type DeleteProgress =
  | { phase: 'collect' }
  | { phase: 'delete'; done: number; total: number; name: string };

export type DeleteResult = {
  /** Rooms that were deleted (left, all members removed). */
  deleted: string[];
  /** Channels inside a deleted space that could not be deleted (no admin rights / not reachable). */
  skipped: string[];
  /** Members that could not be removed (e.g. other admins with the same power). */
  remainingMembers: string[];
};

const roomName = (state: RawStateEvent[], fallback: string): string => {
  const name = findState(state, 'm.room.name')?.content.name;
  return typeof name === 'string' && name.trim() ? name : fallback;
};

/** Collect the room and (for spaces) all its children, children first. */
const planDeletion = async (
  ct: ClientContext,
  rootId: string,
  rootParents: string[]
): Promise<{ plan: PlannedRoom[]; skipped: string[] }> => {
  const { userId } = ct.session;
  const plan: PlannedRoom[] = [];
  const planned = new Map<string, PlannedRoom>();
  const skipped: string[] = [];
  const visited = new Set<string>();

  const visit = async (roomId: string, parentId: string | undefined, via: string[]) => {
    if (visited.has(roomId)) {
      if (parentId) planned.get(roomId)?.parents.add(parentId);
      return;
    }
    visited.add(roomId);
    const isRoot = roomId === rootId;

    let state = await getRoomState(ct, roomId);
    let joinedNow = false;
    if (!isRoot && (!state || !isJoined(state, userId))) {
      // Channels the admin never opened: join them to be able to clean them up.
      const joined = await tryRequest(
        ct,
        postJoin({
          pathParams: { roomIdOrAlias: roomId },
          searchParams: via.length > 0 ? { via, server_name: via } : undefined,
        })
      );
      state = joined ? await getRoomState(ct, roomId) : undefined;
      joinedNow = joined;
    }

    if (!state || !isJoined(state, userId)) {
      if (isRoot) throw new DeleteRoomError(t('Room not found'));
      skipped.push(roomId);
      return;
    }
    if (!isAdminInState(state, userId)) {
      if (isRoot) throw new DeleteRoomError(t('Only admins can delete this.'));
      skipped.push(roomId);
      if (joinedNow) await tryRequest(ct, postLeave({ pathParams: { roomId } }));
      return;
    }

    if (isSpaceState(state)) {
      const children = state.filter(
        (evt) =>
          evt.type === 'm.space.child' &&
          isRoomId(evt.state_key) &&
          Array.isArray(evt.content.via) &&
          evt.content.via.length > 0
      );
      for (let i = 0; i < children.length; i += 1) {
        const child = children[i];
        // eslint-disable-next-line no-await-in-loop
        await visit(child.state_key, roomId, child.content.via as string[]);
      }
    }

    const parents = new Set<string>(parentId ? [parentId] : []);
    if (isRoot) rootParents.forEach((p) => parents.add(p));
    // Spaces the room itself names as parent (other servers/categories).
    state
      .filter((evt) => evt.type === 'm.space.parent' && isRoomId(evt.state_key))
      .forEach((evt) => parents.add(evt.state_key));

    const entry: PlannedRoom = { roomId, name: roomName(state, roomId), state, parents };
    planned.set(roomId, entry);
    plan.push(entry);
  };

  await visit(rootId, undefined, []);
  return { plan, skipped };
};

const closeAndEmptyRoom = async (
  ct: ClientContext,
  room: PlannedRoom,
  deletedSet: Set<string>,
  reason: string
): Promise<string[]> => {
  const { roomId, state } = room;
  const { userId } = ct.session;

  // 1. Unlink from parent spaces that stay around.
  const parents = Array.from(room.parents).filter((p) => !deletedSet.has(p));
  await Promise.all(
    parents.map((parentId) =>
      tryRequest(
        ct,
        putStateEvent({
          pathParams: { roomId: parentId, eventType: 'm.space.child', stateKey: roomId },
          body: {},
        })
      )
    )
  );

  // 2. Close it: nobody can join again, not listed, aliases free again.
  await tryRequest(
    ct,
    putStateEvent({
      pathParams: { roomId, eventType: 'm.room.join_rules', stateKey: '' },
      body: { join_rule: 'invite' },
    })
  );
  await tryRequest(ct, putListRoom({ pathParams: { roomId }, body: { visibility: 'private' } }));
  const aliasContent = findState(state, 'm.room.canonical_alias')?.content;
  const aliases = [
    aliasContent?.alias,
    ...(Array.isArray(aliasContent?.alt_aliases) ? aliasContent.alt_aliases : []),
  ].filter((a): a is string => typeof a === 'string');
  if (aliases.length > 0) {
    await tryRequest(
      ct,
      putStateEvent({
        pathParams: { roomId, eventType: 'm.room.canonical_alias', stateKey: '' },
        body: {},
      })
    );
    await Promise.all(
      aliases.map((alias) => tryRequest(ct, deleteAlias({ pathParams: { roomAlias: alias } })))
    );
  }

  // 3. Remove everybody else (also revokes pending invites and knocks).
  const others = state
    .filter(
      (evt) =>
        evt.type === 'm.room.member' &&
        evt.state_key !== userId &&
        ['join', 'invite', 'knock'].includes(evt.content.membership as string)
    )
    .map((evt) => evt.state_key);
  const remaining: string[] = [];
  for (let i = 0; i < others.length; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const kicked = await tryRequest(
      ct,
      postKick({ pathParams: { roomId }, body: { user_id: others[i], reason } })
    );
    if (!kicked) remaining.push(others[i]);
  }

  // 4. Leave and forget it ourselves.
  await request(ct, postLeave({ pathParams: { roomId } }));
  await tryRequest(ct, postForget({ pathParams: { roomId } }));

  return remaining;
};

/**
 * Delete a channel/category/server for everyone. Only works for admins;
 * throws before changing anything if the user is not admin of `roomId`.
 */
export const deleteRoomForEveryone = async (
  ct: ClientContext,
  roomId: string,
  options: {
    parentIds?: string[];
    reason: string;
    onProgress?: (progress: DeleteProgress) => void;
  }
): Promise<DeleteResult> => {
  options.onProgress?.({ phase: 'collect' });
  const { plan, skipped } = await planDeletion(ct, roomId, options.parentIds ?? []);
  const deletedSet = new Set(plan.map((p) => p.roomId));

  const deleted: string[] = [];
  const remainingMembers = new Set<string>();
  for (let i = 0; i < plan.length; i += 1) {
    const room = plan[i];
    options.onProgress?.({ phase: 'delete', done: i, total: plan.length, name: room.name });
    // eslint-disable-next-line no-await-in-loop
    const remaining = await closeAndEmptyRoom(ct, room, deletedSet, options.reason);
    remaining.forEach((m) => remainingMembers.add(m));
    deleted.push(room.roomId);
  }

  await deleteJoinRooms(ct, deleted).catch(() => undefined);

  return { deleted, skipped, remainingMembers: Array.from(remainingMembers) };
};
