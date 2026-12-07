/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Discord-like drag & drop in the server's channel list. People who may edit
the `m.space.child` events of a server/category can drag channels to a new
position (also into another category) and drag categories up and down.
The new position is stored as `order` in the `m.space.child` events, so every
Matrix client sees the same order.
*/

import React, {
  ReactNode,
  RefObject,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  dropTargetForElements,
  draggable,
  monitorForElements,
} from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import { autoScrollForElements } from '@atlaskit/pragmatic-drag-and-drop-auto-scroll/element';
import { combine } from '@atlaskit/pragmatic-drag-and-drop/combine';
import {
  attachClosestEdge,
  extractClosestEdge,
} from '@atlaskit/pragmatic-drag-and-drop-hitbox/closest-edge';
import { putStateEvent } from 'neurone/lib/api/matrix/client/v3/rooms';
import { parseMatrixResp } from 'neurone/lib/matrix-request';
import { ObjectReader } from 'neurone/lib/utils';
import { useClient } from '../../../hooks/useClient';
import { useRoomsPowerLevels } from '../../../hooks/usePowerLevels';
import { getRoomPermissionsAPI } from '../../../hooks/useRoomPermissions';
import { HierarchyItemRoom, HierarchyItemSpace } from '../../../hooks/useSpaceHierarchy';
import { AllowCondition, StateEvent } from '../../../../types/matrix/room';
import { ASCIILexicalTable, orderKeys } from '../../../utils/ASCIILexicalTable';
import { rateLimitedActions } from '../../../utils/matrix';
import { byOrderKey, byTsOldToNew } from '../../../utils/sort';
import * as css from './SidebarDnD.css';

export type SidebarDragData = {
  caramelSidebarDnD: true;
  kind: 'channel' | 'category';
  roomId: string;
  /** Space whose `m.space.child` event places this item. */
  parentId: string;
  /** Not joined yet (shown dimmed). */
  unjoined?: boolean;
};

type Edge = 'top' | 'bottom';

type HierarchyEntry = { spaceItem: HierarchyItemSpace; childItems: HierarchyItemRoom[] };

type SidebarDnDApi = {
  enabled: boolean;
  canDrag: (data: SidebarDragData) => boolean;
  canDrop: (source: SidebarDragData, target: SidebarDragData) => boolean;
};

const SidebarDnDContext = createContext<SidebarDnDApi>({
  enabled: false,
  canDrag: () => false,
  canDrop: () => false,
});

const isSidebarData = (data: Record<string | symbol, unknown>): boolean =>
  data.caramelSidebarDnD === true;

const toDragData = (data: Record<string | symbol, unknown>): SidebarDragData => ({
  caramelSidebarDnD: true,
  kind: data.kind as SidebarDragData['kind'],
  roomId: data.roomId as string,
  parentId: data.parentId as string,
  unjoined: data.unjoined as boolean | undefined,
});

const sortSiblings = <T extends { ts: number; content: { order?: string } }>(items: T[]): T[] =>
  [...items]
    .sort((a, b) => byTsOldToNew(a.ts, b.ts))
    .sort((a, b) => byOrderKey(a.content.order, b.content.order));

const lex = new ASCIILexicalTable(' '.charCodeAt(0), '~'.charCodeAt(0), 6);

type Positioned = { roomId: string; content: Record<string, unknown> & { order?: string } };

/**
 * Works out new order keys for `siblings` (already in the wanted order) and
 * writes the ones that changed into the parent's `m.space.child` events.
 */
const writeOrder = async (
  requestAuthJSON: ReturnType<typeof useClient>['requestAuthJSON'],
  parentId: string,
  siblings: Positioned[],
  movedRoomId: string
) => {
  const currentOrders = siblings.map((item) =>
    item.roomId !== movedRoomId &&
    typeof item.content.order === 'string' &&
    lex.has(item.content.order)
      ? item.content.order
      : undefined
  );
  const newOrders = orderKeys(lex, currentOrders);
  if (!newOrders) return;

  const changes = newOrders
    .map((orderKey, index) => ({ item: siblings[index], orderKey }))
    .filter(
      (change, index) =>
        change.item.roomId === movedRoomId || change.orderKey !== siblings[index].content.order
    );

  await rateLimitedActions(changes, async ({ item, orderKey }) => {
    const resp = await requestAuthJSON(
      putStateEvent({
        pathParams: { roomId: parentId, eventType: StateEvent.SpaceChild, stateKey: item.roomId },
        body: { ...item.content, order: orderKey },
      })
    );
    const [err] = await parseMatrixResp(resp);
    return err;
  });
};

type SidebarDnDProviderProps = {
  rootSpaceId: string;
  hierarchy: HierarchyEntry[];
  enabled: boolean;
  scrollRef: RefObject<HTMLElement>;
  children: ReactNode;
};

export function SidebarDnDProvider({
  rootSpaceId,
  hierarchy,
  enabled,
  scrollRef,
  children,
}: SidebarDnDProviderProps) {
  const ct = useClient();

  const roomIds = useMemo(
    () => hierarchy.flatMap((e) => [e.spaceItem.roomId, ...e.childItems.map((c) => c.roomId)]),
    [hierarchy]
  );
  const powerLevels = useRoomsPowerLevels(roomIds);

  const canSendState = useCallback(
    (roomId: string, eventType: string): boolean => {
      if (!ct.rooms.join.read.includes(roomId)) return false;
      const pl = powerLevels.get(roomId);
      if (!pl) return false;
      const permissions = getRoomPermissionsAPI(ct.roomToCreators.read.get(roomId), pl);
      return permissions.stateEvent(eventType, ct.session.userId);
    },
    [ct, powerLevels]
  );

  const canManage = useCallback(
    (spaceId: string) => canSendState(spaceId, StateEvent.SpaceChild),
    [canSendState]
  );

  const canDrag = useCallback(
    (data: SidebarDragData) => enabled && data.roomId !== rootSpaceId && canManage(data.parentId),
    [enabled, rootSpaceId, canManage]
  );

  const canDrop = useCallback(
    (source: SidebarDragData, target: SidebarDragData): boolean => {
      if (!enabled || source.roomId === target.roomId) return false;

      if (source.kind === 'category') {
        // categories only move between categories of the same parent
        if (target.kind !== 'category') return false;
        if (target.roomId === rootSpaceId) return source.parentId === rootSpaceId;
        return target.parentId === source.parentId && canManage(source.parentId);
      }

      // channel: dropped on a channel → that channel's category,
      // dropped on a category header → into that category
      const newParent = target.kind === 'category' ? target.roomId : target.parentId;
      if (!canManage(newParent)) return false;
      if (newParent === source.parentId) return true;

      // moving to another category: remove it from the old one and, for
      // restricted channels, let members of the new category join it.
      if (source.unjoined) return false;
      if (!canManage(source.parentId)) return false;
      const restricted = ct.roomToJoinRule.read.get(source.roomId) === 'restricted';
      if (restricted && !canSendState(source.roomId, StateEvent.RoomJoinRules)) return false;
      return true;
    },
    [ct, enabled, rootSpaceId, canManage, canSendState]
  );

  const moveCategory = useCallback(
    async (source: SidebarDragData, target: SidebarDragData, edge: Edge) => {
      const siblings = sortSiblings(
        hierarchy
          .map((e) => e.spaceItem)
          .filter((s) => s.parentId === source.parentId && s.roomId !== source.roomId)
      );
      const moving = hierarchy.find((e) => e.spaceItem.roomId === source.roomId)?.spaceItem;
      if (!moving) return;

      let insertAt = 0;
      if (target.roomId !== rootSpaceId) {
        const targetIndex = siblings.findIndex((s) => s.roomId === target.roomId);
        if (targetIndex < 0) return;
        insertAt = edge === 'top' ? targetIndex : targetIndex + 1;
      }
      siblings.splice(insertAt, 0, moving);

      await writeOrder(ct.requestAuthJSON, source.parentId, siblings, source.roomId);
    },
    [ct, hierarchy, rootSpaceId]
  );

  const moveChannel = useCallback(
    async (source: SidebarDragData, target: SidebarDragData, edge: Edge) => {
      const newParent = target.kind === 'category' ? target.roomId : target.parentId;
      const oldEntry = hierarchy.find((e) => e.spaceItem.roomId === source.parentId);
      const moving = oldEntry?.childItems.find((c) => c.roomId === source.roomId);
      if (!moving) return;

      const newEntry = hierarchy.find((e) => e.spaceItem.roomId === newParent);
      const siblings = sortSiblings(
        (newEntry?.childItems ?? []).filter((c) => c.roomId !== source.roomId)
      );

      let insertAt = 0;
      if (target.kind === 'channel') {
        const targetIndex = siblings.findIndex((c) => c.roomId === target.roomId);
        if (targetIndex < 0) return;
        insertAt = edge === 'top' ? targetIndex : targetIndex + 1;
      }

      const movedContent: Record<string, unknown> = { ...moving.content };
      delete movedContent.order;
      siblings.splice(insertAt, 0, { ...moving, parentId: newParent, content: movedContent });

      if (newParent !== source.parentId) {
        // Restricted channels: members of the new category may join instead of the old one.
        if (ct.roomToJoinRule.read.get(source.roomId) === 'restricted') {
          const joinRuleContent = ct.state.join.joinRules.read.find(
            (e) => e.roomId === source.roomId && e.event.state_key === ''
          )?.event.content;
          if (joinRuleContent) {
            const allow = (ObjectReader.array(joinRuleContent, 'allow') ?? []).filter((rule) => {
              const id = ObjectReader.string(rule, 'room_id');
              return id !== source.parentId && id !== newParent;
            });
            const condition: AllowCondition = { type: 'm.room_membership', room_id: newParent };
            allow.push(condition);
            const resp = await ct.requestAuthJSON(
              putStateEvent({
                pathParams: {
                  roomId: source.roomId,
                  eventType: StateEvent.RoomJoinRules,
                  stateKey: '',
                },
                body: { ...joinRuleContent, allow },
              })
            );
            await parseMatrixResp(resp);
          }
        }

        // Add to the new category first, so the channel never disappears.
        await writeOrder(ct.requestAuthJSON, newParent, siblings, source.roomId);

        await parseMatrixResp(
          await ct.requestAuthJSON(
            putStateEvent({
              pathParams: {
                roomId: source.parentId,
                eventType: StateEvent.SpaceChild,
                stateKey: source.roomId,
              },
              body: {},
            })
          )
        );

        // Keep the channel's own parent pointer in sync (best effort).
        if (canSendState(source.roomId, StateEvent.SpaceParent)) {
          const via = Array.isArray(moving.content.via) ? moving.content.via : [];
          await ct
            .requestAuthJSON(
              putStateEvent({
                pathParams: {
                  roomId: source.roomId,
                  eventType: StateEvent.SpaceParent,
                  stateKey: newParent,
                },
                body: { via, canonical: true },
              })
            )
            .catch(() => undefined);
          await ct
            .requestAuthJSON(
              putStateEvent({
                pathParams: {
                  roomId: source.roomId,
                  eventType: StateEvent.SpaceParent,
                  stateKey: source.parentId,
                },
                body: {},
              })
            )
            .catch(() => undefined);
        }
        return;
      }

      await writeOrder(ct.requestAuthJSON, newParent, siblings, source.roomId);
    },
    [ct, hierarchy, canSendState]
  );

  // keep the latest callbacks for the long-lived drop monitor
  const actionsRef = useRef({ canDrop, moveCategory, moveChannel });
  actionsRef.current = { canDrop, moveCategory, moveChannel };

  useEffect(() => {
    const scrollElement = scrollRef.current;
    if (!enabled || !scrollElement) return undefined;

    return combine(
      monitorForElements({
        canMonitor: ({ source }) => isSidebarData(source.data),
        onDrop: ({ source, location }) => {
          const target = location.current.dropTargets[0];
          if (!target || !isSidebarData(target.data)) return;
          const sourceData = toDragData(source.data);
          const targetData = toDragData(target.data);
          const edge: Edge = extractClosestEdge(target.data) === 'top' ? 'top' : 'bottom';
          const actions = actionsRef.current;
          if (!actions.canDrop(sourceData, targetData)) return;

          const move = sourceData.kind === 'category' ? actions.moveCategory : actions.moveChannel;
          move(sourceData, targetData, edge).catch((e) => console.error(e));
        },
      }),
      autoScrollForElements({ element: scrollElement })
    );
  }, [enabled, scrollRef]);

  const api = useMemo(() => ({ enabled, canDrag, canDrop }), [enabled, canDrag, canDrop]);

  return <SidebarDnDContext.Provider value={api}>{children}</SidebarDnDContext.Provider>;
}

type SidebarDnDItemProps = {
  data: SidebarDragData;
  children: ReactNode;
};

/** Makes one row of the channel list draggable and a drop target. */
export function SidebarDnDItem({ data, children }: SidebarDnDItemProps) {
  const { enabled, canDrag, canDrop } = useContext(SidebarDnDContext);
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [dropEdge, setDropEdge] = useState<Edge | 'inside'>();

  const { kind, roomId, parentId, unjoined } = data;
  const dragAllowed = canDrag(data);

  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return undefined;
    const itemData: SidebarDragData = { caramelSidebarDnD: true, kind, roomId, parentId, unjoined };

    const updateEdge = (
      source: Record<string | symbol, unknown>,
      self: Record<string | symbol, unknown>
    ) => {
      const src = toDragData(source);
      if (!canDrop(src, itemData)) {
        setDropEdge(undefined);
        return;
      }
      if (src.kind === 'channel' && kind === 'category') {
        setDropEdge('inside');
        return;
      }
      setDropEdge(extractClosestEdge(self) === 'top' ? 'top' : 'bottom');
    };

    return combine(
      dragAllowed
        ? draggable({
            element,
            getInitialData: () => itemData,
            onDragStart: () => setDragging(true),
            onDrop: () => setDragging(false),
          })
        : () => undefined,
      dropTargetForElements({
        element,
        canDrop: ({ source }) => isSidebarData(source.data),
        getData: ({ input }) =>
          attachClosestEdge(itemData, { element, input, allowedEdges: ['top', 'bottom'] }),
        onDragEnter: ({ source, self }) => updateEdge(source.data, self.data),
        onDrag: ({ source, self }) => updateEdge(source.data, self.data),
        onDragLeave: () => setDropEdge(undefined),
        onDrop: () => setDropEdge(undefined),
      })
    );
  }, [enabled, dragAllowed, canDrop, kind, roomId, parentId, unjoined]);

  return (
    <div
      ref={ref}
      className={css.DnDItem}
      data-dragging={dragging || undefined}
      data-drop-edge={dropEdge}
    >
      {children}
    </div>
  );
}
