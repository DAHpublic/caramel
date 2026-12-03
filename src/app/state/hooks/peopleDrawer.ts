import { useAtomValue } from 'jotai';
import { useSetting } from './settings';
import { mDirectAtom } from '../mDirectList';

/**
 * Caramel: direct messages keep their own member-list toggle (closed by
 * default), so a DM looks like a conversation with a person and not like a
 * channel with two members.
 */
export const usePeopleDrawer = (roomId: string): [boolean, (open: boolean) => void] => {
  const directs = useAtomValue(mDirectAtom);
  const [channelDrawer, setChannelDrawer] = useSetting('isPeopleDrawer');
  const [directDrawer, setDirectDrawer] = useSetting('isPeopleDrawerDirect');

  if (directs.has(roomId)) {
    return [directDrawer === true, setDirectDrawer];
  }
  return [channelDrawer, setChannelDrawer];
};
