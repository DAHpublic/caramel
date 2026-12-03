import React, { useState } from 'react';
import { Avatar, Box, Icon, Icons, Spinner, Text, color, config } from 'folds';
import { postJoin } from 'neurone/lib/api/matrix/client/v3/join';
import { parseMatrixResp, printMatrixError } from 'neurone/lib/matrix-request';
import { SpaceHierarchyRoomChunk } from 'neurone/lib/api/types';
import { NavButton, NavItem, NavItemContent } from '../../../components/nav';
import { RoomIcon } from '../../../components/room-avatar';
import { useClient } from '../../../hooks/useClient';
import { JoinRule } from '../../../../types/matrix/room';
import { t } from '../../../i18n';

type UnjoinedChannelItemProps = {
  roomId: string;
  chunk?: SpaceHierarchyRoomChunk;
  via?: string[];
  /** Called once the join request succeeded; the parent opens the room after sync. */
  onJoined: (roomId: string) => void;
};

/**
 * Caramel: a channel in the server that the user hasn't joined yet. It is shown
 * a bit dimmed; one click joins it and opens it, like in Discord.
 */
export function UnjoinedChannelItem({ roomId, chunk, via, onJoined }: UnjoinedChannelItemProps) {
  const ct = useClient();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string>();

  const name = chunk?.name ?? chunk?.canonical_alias ?? t('Unnamed Channel');

  const handleJoin = async () => {
    if (joining) return;
    setError(undefined);
    setJoining(true);
    try {
      const response = await ct.requestAuthJSON(
        postJoin({
          pathParams: { roomIdOrAlias: roomId },
          searchParams: { via, server_name: via },
        })
      );
      const [err] = await parseMatrixResp(response);
      if (err) {
        setJoining(false);
        setError(printMatrixError(err));
        return;
      }
      onJoined(roomId);
    } catch (e) {
      setJoining(false);
      setError(e instanceof Error ? e.message : t('Failed to join channel.'));
    }
  };

  return (
    <NavItem variant="Background" radii="400">
      <NavButton onClick={handleJoin} title={error ?? `Join ${name}`} aria-busy={joining}>
        <NavItemContent>
          <Box as="span" grow="Yes" alignItems="Center" gap="200">
            <Avatar size="200" radii="400">
              {joining ? (
                <Spinner size="100" variant="Secondary" />
              ) : (
                <RoomIcon
                  style={{ opacity: config.opacity.P300 }}
                  size="100"
                  joinRule={chunk?.join_rule as JoinRule | undefined}
                  roomType={chunk?.room_type}
                />
              )}
            </Avatar>
            <Box as="span" grow="Yes">
              <Text
                as="span"
                size="Inherit"
                priority="300"
                truncate
                style={{ opacity: config.opacity.P400 }}
              >
                {name}
              </Text>
            </Box>
            {error ? (
              <Icon size="50" src={Icons.Warning} style={{ color: color.Critical.Main }} />
            ) : (
              <Icon size="50" src={Icons.Plus} style={{ opacity: config.opacity.P300 }} />
            )}
          </Box>
        </NavItemContent>
      </NavButton>
    </NavItem>
  );
}
