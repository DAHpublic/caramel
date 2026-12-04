/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { useEffect, useState } from 'react';
import { useClient } from './useClient';
import { CallMember, CallSession } from '../../client/call';
import { useObservableValue } from './useObservableValue';
import { isCallRoom } from '../utils/room';

export const useCallSession = (roomId: string): CallSession => {
  const ct = useClient();

  return ct.callSessions.getSession(roomId);
};

export const useCallMembersChange = (
  session: CallSession,
  callback: (members: CallMember[]) => void
): void => {
  useEffect(() => {
    const unsub = session.members.subscribe(callback);
    return () => {
      unsub();
    };
  }, [session, callback]);
};

export const useCallMembers = (session: CallSession): CallMember[] => {
  const members = useObservableValue(session.members);

  return members;
};

/**
 * Caramel: how many people are in voice channels among the given rooms, e.g.
 * to show a speaker badge on a server in the sidebar while friends are talking.
 */
export const useActiveVoiceCount = (roomIds: string[]): number => {
  const ct = useClient();
  const [count, setCount] = useState(0);

  useEffect(() => {
    const callRooms = roomIds.filter((roomId) => isCallRoom(ct.roomToType.read.get(roomId)));
    const counts = new Map<string, number>();
    const publish = () => {
      let total = 0;
      counts.forEach((n) => {
        total += n;
      });
      setCount(total);
    };
    const unsubs = callRooms.map((roomId) => {
      const session = ct.callSessions.getSession(roomId);
      counts.set(roomId, session.members.read.length);
      return session.members.subscribe((members) => {
        counts.set(roomId, members.length);
        publish();
      });
    });
    publish();
    return () => unsubs.forEach((unsub) => unsub());
  }, [ct, roomIds]);

  return count;
};

/**
 * Caramel: voice channels among the given rooms that currently have people in
 * them, with their call members. Used by the home overview.
 */
export const useActiveCallRooms = (roomIds: string[]): Map<string, CallMember[]> => {
  const ct = useClient();
  const [active, setActive] = useState<Map<string, CallMember[]>>(() => new Map());

  useEffect(() => {
    const callRooms = roomIds.filter((roomId) => isCallRoom(ct.roomToType.read.get(roomId)));
    const members = new Map<string, CallMember[]>();
    const publish = () => {
      const next = new Map<string, CallMember[]>();
      members.forEach((m, roomId) => {
        if (m.length > 0) next.set(roomId, m);
      });
      setActive(next);
    };
    const unsubs = callRooms.map((roomId) => {
      const session = ct.callSessions.getSession(roomId);
      members.set(roomId, session.members.read);
      return session.members.subscribe((m) => {
        members.set(roomId, m);
        publish();
      });
    });
    publish();
    return () => unsubs.forEach((unsub) => unsub());
  }, [ct, roomIds]);

  return active;
};
