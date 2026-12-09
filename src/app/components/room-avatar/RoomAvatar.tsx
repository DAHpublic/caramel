/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { AvatarFallback, AvatarImage, Icon, Icons } from 'folds';
import React, {
  ComponentProps,
  ReactEventHandler,
  ReactNode,
  forwardRef,
  useCallback,
  useState,
} from 'react';
import classNames from 'classnames';
import * as css from './RoomAvatar.css';
import { getRoomIconSrc } from '../../utils/room';
import { avatarColorMXID } from '../../../util/colorMXID';
import { JoinRule } from '../../../types/matrix/room';
import { useDocumentVisibilityChange } from '../../hooks/useDocumentVisibilityChange';
import { useDocumentFocusChange } from '../../hooks/useDocumentFocusChange';

type RoomAvatarErrorProps = {
  roomId: string;
  setError: (error: boolean) => void;
  children: ReactNode;
};
function RoomAvatarError({ roomId, setError, children }: RoomAvatarErrorProps) {
  const handleVisibilityChange = useCallback(
    (visible: boolean) => {
      if (visible) setError(false);
    },
    [setError]
  );

  useDocumentVisibilityChange(handleVisibilityChange);
  useDocumentFocusChange(handleVisibilityChange);

  return (
    <AvatarFallback
      style={{ backgroundColor: avatarColorMXID(roomId ?? ''), color: '#fff' }}
      className={css.RoomAvatar}
    >
      {children}
    </AvatarFallback>
  );
}

type RoomAvatarProps = {
  roomId: string;
  src?: string;
  alt?: string;
  renderFallback: () => ReactNode;
  /**
   * Caramel: no colored circle behind the fallback, it takes the parent's
   * colors instead (server icons in the rail follow the theme this way).
   */
  plainFallback?: boolean;
};
export function RoomAvatar({ roomId, src, alt, renderFallback, plainFallback }: RoomAvatarProps) {
  const [error, setError] = useState(false);

  const handleLoad: ReactEventHandler<HTMLImageElement> = (evt) => {
    evt.currentTarget.setAttribute('data-image-loaded', 'true');
  };

  if (!src) {
    return (
      <AvatarFallback
        style={
          plainFallback
            ? { backgroundColor: 'transparent', color: 'inherit' }
            : { backgroundColor: avatarColorMXID(roomId ?? ''), color: '#fff' }
        }
        className={css.RoomAvatar}
      >
        {renderFallback()}
      </AvatarFallback>
    );
  }

  if (error) {
    return (
      <RoomAvatarError roomId={roomId} setError={setError}>
        {renderFallback()}
      </RoomAvatarError>
    );
  }

  return (
    <AvatarImage
      className={classNames(css.RoomAvatar, css.RoomAvatarImg)}
      src={src}
      alt={alt}
      onError={() => setError(true)}
      onLoad={handleLoad}
      draggable={false}
    />
  );
}

export const RoomIcon = forwardRef<
  SVGSVGElement,
  Omit<ComponentProps<typeof Icon>, 'src'> & {
    joinRule?: JoinRule;
    roomType?: string;
  }
>(({ joinRule, roomType, ...props }, ref) => (
  // Caramel: like Discord, public channels show a plain # / speaker icon.
  // Only private channels get a marker (lock); the globe badge made every
  // row look busy. Settings still show the full join rule icons.
  <Icon
    src={getRoomIconSrc(Icons, roomType, joinRule === 'public' ? undefined : joinRule)}
    {...props}
    ref={ref}
  />
));
