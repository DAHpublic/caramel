import React, { useEffect, useRef } from 'react';
import { BackRouteHandler } from '../../components/BackRouteHandler';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { useIsNavListRoute } from '../../pages/MobileFriendly';
import { useCloseMobileDrawer } from './mobileDrawer';

/** How far (px) the finger has to travel before we decide on a direction. */
const LOCK_PX = 10;
/** A swipe this long always counts … */
const COMMIT_PX = 80;
/** … a shorter but quick flick counts too. */
const FLICK_PX = 40;
const FLICK_MS = 250;
/** How strongly the screen follows the finger while swiping. */
const FOLLOW = 0.35;
const FOLLOW_MAX_PX = 96;
/** Safari (not the installed app) uses the left edge for its own back gesture. */
const BROWSER_EDGE_PX = 24;

export const SWIPE_SURFACE_ATTR = 'data-swipe-surface';

const isStandalone = (): boolean =>
  window.matchMedia?.('(display-mode: standalone)').matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

const hasHorizontalScroll = (el: HTMLElement): boolean => {
  if (el.scrollWidth <= el.clientWidth + 1) return false;
  const { overflowX } = window.getComputedStyle(el);
  return overflowX === 'auto' || overflowX === 'scroll';
};

/** Touches that must stay with the element they started on. */
const ignoreTouchTarget = (target: EventTarget | null): boolean => {
  if (!(target instanceof Element)) return true;
  if (target.closest('#portalContainer')) return true; // dialogs, menus, viewers
  if (
    target.closest(
      'input, textarea, select, [contenteditable="true"], [data-no-swipe], [role="slider"]'
    )
  ) {
    return true;
  }
  let el: Element | null = target;
  while (el && el !== document.body) {
    if (el instanceof HTMLElement && hasHorizontalScroll(el)) return true;
    el = el.parentElement;
  }
  const selection = window.getSelection();
  if (selection && !selection.isCollapsed) return true; // selecting text
  return false;
};

type SwipeListenerProps = {
  /** Called on a swipe to the right (finger moves right). */
  onSwipeRight?: () => void;
  /** Called on a swipe to the left; returns false if nothing happened. */
  onSwipeLeft?: () => boolean;
};

function SwipeListener({ onSwipeRight, onSwipeLeft }: SwipeListenerProps) {
  const handlers = useRef({ onSwipeRight, onSwipeLeft });
  handlers.current = { onSwipeRight, onSwipeLeft };

  useEffect(() => {
    type Gesture = {
      x: number;
      y: number;
      time: number;
      state: 'pending' | 'swiping' | 'ignored';
      dx: number;
    };
    let gesture: Gesture | undefined;

    const surface = (): HTMLElement | null =>
      document.querySelector<HTMLElement>(`[${SWIPE_SURFACE_ATTR}]`);

    const setOffset = (px: number, animate: boolean) => {
      const el = surface();
      if (!el) return;
      el.style.transition = animate ? 'transform 160ms ease-out' : 'none';
      el.style.transform = px ? `translateX(${px}px)` : '';
    };

    const reset = (animate: boolean) => {
      setOffset(0, animate);
      gesture = undefined;
    };

    const handleStart = (evt: TouchEvent) => {
      gesture = undefined;
      if (evt.touches.length !== 1) return;
      const touch = evt.touches[0];
      if (!isStandalone() && touch.clientX <= BROWSER_EDGE_PX) return;
      if (ignoreTouchTarget(evt.target)) return;
      gesture = { x: touch.clientX, y: touch.clientY, time: Date.now(), state: 'pending', dx: 0 };
    };

    const handleMove = (evt: TouchEvent) => {
      if (!gesture || gesture.state === 'ignored') return;
      if (evt.touches.length !== 1) {
        reset(true);
        return;
      }
      const touch = evt.touches[0];
      const dx = touch.clientX - gesture.x;
      const dy = touch.clientY - gesture.y;

      if (gesture.state === 'pending') {
        if (Math.abs(dx) < LOCK_PX && Math.abs(dy) < LOCK_PX) return;
        const horizontal = Math.abs(dx) > Math.abs(dy) * 1.5;
        const allowed = dx > 0 ? !!handlers.current.onSwipeRight : !!handlers.current.onSwipeLeft;
        gesture.state = horizontal && allowed ? 'swiping' : 'ignored';
        if (gesture.state === 'ignored') return;
      }

      // only follow the finger in the allowed direction
      const allowedDx =
        (dx > 0 && handlers.current.onSwipeRight) || (dx < 0 && handlers.current.onSwipeLeft)
          ? dx
          : 0;
      gesture.dx = allowedDx;
      if (evt.cancelable) evt.preventDefault(); // no vertical scrolling while swiping
      const follow = Math.max(-FOLLOW_MAX_PX, Math.min(FOLLOW_MAX_PX, allowedDx * FOLLOW));
      setOffset(follow, false);
    };

    const handleEnd = () => {
      if (!gesture || gesture.state !== 'swiping') {
        gesture = undefined;
        return;
      }
      const { dx, time } = gesture;
      const quick = Date.now() - time <= FLICK_MS && Math.abs(dx) >= FLICK_PX;
      const commit = Math.abs(dx) >= COMMIT_PX || quick;
      let done = false;
      if (commit && dx > 0 && handlers.current.onSwipeRight) {
        handlers.current.onSwipeRight();
        done = true;
      } else if (commit && dx < 0 && handlers.current.onSwipeLeft) {
        done = handlers.current.onSwipeLeft();
      }
      // after navigating the new screen should appear in place right away
      reset(!done);
    };

    const handleCancel = () => reset(true);

    window.addEventListener('touchstart', handleStart, { passive: true });
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleEnd, { passive: true });
    window.addEventListener('touchcancel', handleCancel, { passive: true });
    return () => {
      window.removeEventListener('touchstart', handleStart);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleEnd);
      window.removeEventListener('touchcancel', handleCancel);
      setOffset(0, false);
    };
  }, []);

  return null;
}

function ListSwipe() {
  const closeDrawer = useCloseMobileDrawer();
  return <SwipeListener onSwipeLeft={closeDrawer} />;
}

/**
 * Caramel: swipe navigation on phones, like in Discord.
 * - In a channel, swipe right (anywhere) to open the sidebar / channel list.
 * - In the sidebar, swipe left to go back to the channel you came from.
 */
export function SwipeNavigation() {
  const screenSize = useScreenSizeContext();
  const navListRoute = useIsNavListRoute();
  if (screenSize !== ScreenSize.Mobile) return null;
  if (navListRoute) return <ListSwipe />;
  return <BackRouteHandler>{(onBack) => <SwipeListener onSwipeRight={onBack} />}</BackRouteHandler>;
}
