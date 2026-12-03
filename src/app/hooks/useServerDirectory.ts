import { useEffect, useMemo, useRef } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { SpaceHierarchyRoomChunk } from 'neurone/lib/api/types';
import { getHierarchy, GetHierarchyOK } from 'neurone/lib/api/matrix/client/v1/rooms';
import { postJoin } from 'neurone/lib/api/matrix/client/v3/join';
import { parseMatrixResp } from 'neurone/lib/matrix-request';
import { useClient } from './useClient';
import { useObservableValue } from './useObservableValue';
import { useAllJoinedRoomsSet } from './useAllJoinedRoomsSet';
import { isRoomId } from '../utils/matrix';
import { RoomType } from '../../types/matrix/room';
import type { HierarchyItemRoom, HierarchyItemSpace } from './useSpaceHierarchy';

/*
 * Caramel: Discord-like server directory.
 *
 * Matrix only syncs rooms you have joined, so channels/categories created by
 * others don't show up in the sidebar until you join them. We ask the server
 * for the space hierarchy (which also includes rooms you *could* join) and use
 * that to show unjoined channels in the sidebar, and to quietly join the
 * categories of a server so their channels can be listed.
 */

const PAGE_LIMIT = 100;
const MAX_PAGES = 10;
const REFRESH_INTERVAL = 2 * 60 * 1000;

const JOINABLE_RULES = new Set(['public', 'restricted', 'knock_restricted']);

export const isJoinableChunk = (chunk: SpaceHierarchyRoomChunk | undefined): boolean =>
  !!chunk && JOINABLE_RULES.has(chunk.join_rule ?? 'public');

export type ServerDirectory = Map<string, SpaceHierarchyRoomChunk>;

/** All rooms reachable in a server (including ones the user hasn't joined). */
export const useServerDirectory = (rootSpaceId: string): ServerDirectory => {
  const ct = useClient();
  const roomToChildEvents = useObservableValue(ct.roomToChildEvents);
  const spaceRooms = useObservableValue(ct.spaceRooms);

  // Refetch whenever the children of the server or one of its joined
  // categories change (e.g. someone added a channel).
  const childKey = useMemo(() => {
    const ids: string[] = [];
    const visited = new Set<string>();
    const walk = (spaceId: string) => {
      if (visited.has(spaceId)) return;
      visited.add(spaceId);
      roomToChildEvents.get(spaceId)?.forEach((evt) => {
        const childId = evt.state_key;
        if (!childId || !isRoomId(childId)) return;
        ids.push(childId);
        if (spaceRooms.has(childId)) walk(childId);
      });
    };
    walk(rootSpaceId);
    return ids.sort().join(',');
  }, [rootSpaceId, roomToChildEvents, spaceRooms]);

  const { data } = useQuery({
    queryKey: [rootSpaceId, 'caramel_server_directory', childKey],
    queryFn: async () => {
      const rooms: SpaceHierarchyRoomChunk[] = [];
      let from: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        // eslint-disable-next-line no-await-in-loop
        const response = await ct.requestAuthJSON(
          getHierarchy({
            pathParams: { roomId: rootSpaceId },
            searchParams: {
              from,
              max_depth: 3,
              limit: PAGE_LIMIT,
              suggested_only: false,
            },
          })
        );
        // eslint-disable-next-line no-await-in-loop
        const [err, result] = await parseMatrixResp<GetHierarchyOK>(response);
        if (err) throw err.data;
        rooms.push(...result.rooms);
        from = result.next_batch;
        if (!from) break;
      }
      const map: ServerDirectory = new Map();
      rooms.forEach((r) => map.set(r.room_id, r));
      return map;
    },
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_INTERVAL,
    refetchOnWindowFocus: true,
    retry: 2,
  });

  return useMemo(() => data ?? new Map(), [data]);
};

/**
 * Quietly join the categories (sub-spaces) of a server the user is allowed to
 * join. Categories are just containers; joining them lets the sidebar list
 * their channels. Private (invite-only) categories are left alone.
 */
export const useAutoJoinServerCategories = (rootSpaceId: string, directory: ServerDirectory) => {
  const ct = useClient();
  const allJoined = useAllJoinedRoomsSet();
  const roomToChildEvents = useObservableValue(ct.roomToChildEvents);
  const attempted = useRef(new Set<string>());

  useEffect(() => {
    if (!allJoined.has(rootSpaceId)) return;

    // categories referenced by the server or by one of its joined categories
    const viaFor = new Map<string, string[]>();
    allJoined.forEach((parentId) => {
      if (parentId !== rootSpaceId && !directory.has(parentId)) return;
      roomToChildEvents.get(parentId)?.forEach((evt) => {
        const { via } = evt.content as { via?: unknown };
        if (evt.state_key && Array.isArray(via)) viaFor.set(evt.state_key, via as string[]);
      });
    });

    directory.forEach((chunk, roomId) => {
      if (chunk.room_type !== RoomType.Space) return;
      if (roomId === rootSpaceId || allJoined.has(roomId)) return;
      if (!isJoinableChunk(chunk) || chunk.join_rule === 'knock_restricted') return;
      if (!viaFor.has(roomId)) return;
      if (attempted.current.has(roomId)) return;
      attempted.current.add(roomId);

      const via = viaFor.get(roomId);
      ct.requestAuthJSON(
        postJoin({
          pathParams: { roomIdOrAlias: roomId },
          searchParams: { via, server_name: via },
        })
      )
        .then((response) => parseMatrixResp(response))
        .catch(() => undefined);
    });
  }, [ct, rootSpaceId, directory, allJoined, roomToChildEvents]);
};

type JoinedHierarchyEntry = {
  spaceItem: HierarchyItemSpace;
  childItems: HierarchyItemRoom[];
};

/**
 * Add channels the user hasn't joined yet (but may join) to the sidebar
 * hierarchy. Returns the merged hierarchy and the set of unjoined room ids.
 */
export const useHierarchyWithUnjoined = (
  rootSpaceId: string,
  joinedHierarchy: JoinedHierarchyEntry[],
  directory: ServerDirectory
): { hierarchy: JoinedHierarchyEntry[]; unjoined: Set<string> } => {
  const ct = useClient();
  const roomToChildEvents = useObservableValue(ct.roomToChildEvents);
  const spaceRooms = useObservableValue(ct.spaceRooms);
  const allJoined = useAllJoinedRoomsSet();

  return useMemo(() => {
    const unjoined = new Set<string>();

    const unjoinedChildren = (spaceId: string): HierarchyItemRoom[] => {
      const items: HierarchyItemRoom[] = [];
      roomToChildEvents.get(spaceId)?.forEach((evt) => {
        const childId = evt.state_key;
        if (!childId || !isRoomId(childId)) return;
        if (allJoined.has(childId) || spaceRooms.has(childId)) return;
        const chunk = directory.get(childId);
        if (!chunk || chunk.room_type === RoomType.Space || !isJoinableChunk(chunk)) return;
        unjoined.add(childId);
        items.push({
          roomId: childId,
          content: evt.content,
          ts: evt.origin_server_ts,
          parentId: spaceId,
        });
      });
      return items;
    };

    const hierarchy = joinedHierarchy.map((entry) => {
      const extra = unjoinedChildren(entry.spaceItem.roomId);
      if (extra.length === 0) return entry;
      return { spaceItem: entry.spaceItem, childItems: [...entry.childItems, ...extra] };
    });

    if (!hierarchy.some((entry) => entry.spaceItem.roomId === rootSpaceId)) {
      const rootExtra = unjoinedChildren(rootSpaceId);
      if (rootExtra.length > 0) {
        hierarchy.unshift({
          spaceItem: { roomId: rootSpaceId, content: { via: [] }, ts: 0, space: true },
          childItems: rootExtra,
        });
      }
    }

    return { hierarchy, unjoined };
  }, [rootSpaceId, joinedHierarchy, directory, roomToChildEvents, spaceRooms, allJoined]);
};
