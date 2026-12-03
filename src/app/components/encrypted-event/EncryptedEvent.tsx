/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import React, { ReactNode, useMemo } from 'react';
import { as, Box, color, config, Icon, Icons, Text } from 'folds';
import { MessageEventWithoutRoomId } from 'neurone/lib/api/types';
import { MegolmDecryptionError } from 'neurone/lib/crypto/machine';
import {
  DecryptionManager,
  EventDecryptionIdle,
  EventDecryptionPending,
  EventDecryptionSuccess,
} from '../../../client/decryption';
import { useObservableValue } from '../../hooks/useObservableValue';
import { t } from '../../i18n';

export const MessageDecryptionIdle = as<'div', { children?: never }>(({ ...props }, ref) => (
  <Box as="span" alignItems="Center" gap="100" {...props} ref={ref}>
    <Icon size="50" src={Icons.ShieldLock} />
    <i>{t('Decrypt message event to view.')}</i>
  </Box>
));

export const MessageDecryptionPending = as<'div', { children?: never }>(({ ...props }, ref) => (
  <Box as="span" alignItems="Center" gap="100" {...props} ref={ref}>
    <Icon size="50" src={Icons.Clock} />
    <i>{t('Waiting for message to be decrypted...')}</i>
  </Box>
));

export const MessageDecryptionError = as<'div', { message: string; children?: never }>(
  ({ message, ...props }, ref) => (
    <Box
      as="span"
      alignItems="Center"
      gap="100"
      style={{ color: color.Critical.Main, opacity: config.opacity.P300 }}
      {...props}
      ref={ref}
    >
      <Icon size="50" src={Icons.Warning} />
      <i>{message}</i>
    </Box>
  )
);

/**
 * Caramel: verständliche Texte statt der technischen Meldungen aus dem Krypto-SDK
 * (z. B. "Can't find the room key to decrypt the event, withheld code: None").
 * Die Originalmeldung bleibt als Tooltip erhalten.
 */
export const getDecryptionErrorMessage = (error: MegolmDecryptionError): string => {
  switch (error.code) {
    case 'missing-room-key':
    case 'unknown-message-index':
      if (error.withheldCode === 'm.unverified') {
        return t(
          'Unreadable: the sender only shares keys with verified devices. Verify this device under Settings → Devices.'
        );
      }
      return t(
        'Unreadable: this message was encrypted before this device had access. Verifying the device under Settings → Devices can unlock older messages.'
      );
    case 'unknown-sender-device':
    case 'unsigned-sender-device':
    case 'sender-identity-verification-violation':
    case 'mismatched-identity-keys':
    case 'mismatched-sender':
      return t("Unreadable: the sender's device could not be verified.");
    default:
      return t('Unreadable: the message could not be decrypted.');
  }
};

type EncryptedMessageEventProps = {
  decryptionManager: DecryptionManager;
  roomId: string;
  event: MessageEventWithoutRoomId;
  size?: 'T300' | 'T200' | 'T400';
  truncate?: boolean;
  children: (decryptedEvent: MessageEventWithoutRoomId) => ReactNode;
};

export function EncryptedMessageEvent({
  decryptionManager,
  roomId,
  event,
  size = 'T400',
  truncate = false,
  children,
}: EncryptedMessageEventProps) {
  // Memoize the result because it can return new EncryptedEvent
  // on every call if event content is missing sessionId.
  // It can cause infinite re-renders in pair with `decryption`
  const encryptedEvent = useMemo(
    () => decryptionManager.decryptableMessageEvent(roomId, event),
    [roomId, event, decryptionManager]
  );

  if (encryptedEvent.decryption.read instanceof EventDecryptionIdle) {
    encryptedEvent.decrypt();
  }

  const decryption = useObservableValue(encryptedEvent.decryption);

  if (decryption instanceof EventDecryptionIdle) {
    return (
      <Text size={size} truncate={truncate}>
        <MessageDecryptionIdle />
      </Text>
    );
  }

  if (decryption instanceof EventDecryptionPending) {
    return (
      <Text size={size} truncate={truncate}>
        <MessageDecryptionPending />
      </Text>
    );
  }

  if (decryption instanceof EventDecryptionSuccess) {
    return children(decryption.event);
  }

  const { cause, error } = decryption;

  if (cause) {
    return (
      <Text size={size} truncate={truncate}>
        <MessageDecryptionError
          message={
            cause instanceof Error
              ? cause.message
              : t('Unknown error occurs while decrypting message.')
          }
        />
      </Text>
    );
  }

  if (!error) {
    return (
      <Text size={size} truncate={truncate}>
        <MessageDecryptionError message="Unknown error occurs while decrypting message." />
      </Text>
    );
  }

  return (
    <Text size={size} truncate={truncate}>
      <MessageDecryptionError
        message={getDecryptionErrorMessage(error)}
        title={error.description}
      />
    </Text>
  );
}
