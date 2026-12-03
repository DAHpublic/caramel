import React, { useEffect } from 'react';
import { BackRouteHandler } from '../../components/BackRouteHandler';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';

const EDGE_PX = 28;
const MIN_DISTANCE_PX = 70;
const MAX_VERTICAL_PX = 60;

function SwipeListener({ onBack }: { onBack: () => void }) {
  useEffect(() => {
    let start: { x: number; y: number } | undefined;

    const handleStart = (evt: TouchEvent) => {
      const touch = evt.touches[0];
      start =
        touch && touch.clientX <= EDGE_PX ? { x: touch.clientX, y: touch.clientY } : undefined;
    };
    const handleEnd = (evt: TouchEvent) => {
      const touch = evt.changedTouches[0];
      if (!start || !touch) return;
      const dx = touch.clientX - start.x;
      const dy = Math.abs(touch.clientY - start.y);
      start = undefined;
      if (dx >= MIN_DISTANCE_PX && dy <= MAX_VERTICAL_PX) onBack();
    };

    window.addEventListener('touchstart', handleStart, { passive: true });
    window.addEventListener('touchend', handleEnd, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleStart);
      window.removeEventListener('touchend', handleEnd);
    };
  }, [onBack]);

  return null;
}

/**
 * Caramel: on phones, swiping in from the left edge goes back from a channel
 * to the channel list, like in most chat apps.
 */
export function EdgeSwipeBack() {
  const screenSize = useScreenSizeContext();
  if (screenSize !== ScreenSize.Mobile) return null;
  return <BackRouteHandler>{(onBack) => <SwipeListener onBack={onBack} />}</BackRouteHandler>;
}
