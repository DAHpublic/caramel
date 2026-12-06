import { useEffect } from 'react';
import { color, toRem } from 'folds';
import { ScreenSize, useScreenSizeContext } from '../../hooks/useScreenSize';
import { useIsNavListRoute } from '../../pages/MobileFriendly';

const RAIL = `var(--cm-rail, ${color.Background.Container})`;
const NAV_HEADER = color.Background.Container;
const PANEL = `var(--cm-panel, ${color.Background.ContainerHover})`;
const SURFACE = color.Surface.Container;

const RAIL_END = `calc(var(--safe-left) + ${toRem(72)})`;
const NAV_END = `calc(var(--safe-left) + ${toRem(72 + 256)})`;

const columns = (stops: [string, string | undefined][]): string => {
  const parts: string[] = [];
  let from = '0px';
  stops.forEach(([c, to]) => {
    parts.push(to ? `${c} ${from} ${to}` : `${c} ${from}`);
    if (to) from = to;
  });
  return `linear-gradient(to right, ${parts.join(', ')})`;
};

const solid = (c: string): string => `linear-gradient(${c}, ${c})`;

const strips = (top: string, bottom: string, rest: string): string =>
  [
    // a banner at the very top (see SafeArea.css.ts) takes over the top strip
    `var(--cm-safe-top-banner, ${top}) left top / 100% calc(var(--safe-top) + 1px) no-repeat`,
    `${bottom} left bottom / 100% calc(var(--safe-bottom) + 1px) no-repeat`,
    rest,
  ].join(', ');

/**
 * Caramel: paint the safe-area strips around #root (status bar on top, home
 * indicator at the bottom) in the colours of the UI right next to them, so the
 * app looks like it continues under the system bars without any UI being
 * drawn there.
 */
export function useSafeAreaBackground() {
  const screenSize = useScreenSizeContext();
  const navListRoute = useIsNavListRoute();
  const mobile = screenSize === ScreenSize.Mobile;

  let background: string;
  if (mobile && !navListRoute) {
    // a channel / page is open full screen: header on top, composer below
    background = strips(solid(SURFACE), solid(SURFACE), SURFACE);
  } else if (mobile) {
    background = strips(
      columns([
        [RAIL, RAIL_END],
        [NAV_HEADER, undefined],
      ]),
      columns([
        [RAIL, RAIL_END],
        [PANEL, undefined],
      ]),
      NAV_HEADER
    );
  } else {
    background = strips(
      columns([
        [RAIL, RAIL_END],
        [NAV_HEADER, NAV_END],
        [SURFACE, undefined],
      ]),
      columns([
        [RAIL, RAIL_END],
        [PANEL, NAV_END],
        [SURFACE, undefined],
      ]),
      SURFACE
    );
  }

  useEffect(() => {
    // Set on #root (not :root) so the theme variables it refers to resolve.
    const root = document.getElementById('root');
    if (!root) return undefined;
    root.style.setProperty('--cm-safe-bg', background);
    return () => {
      root.style.removeProperty('--cm-safe-bg');
    };
  }, [background]);
}

const KEYBOARD_MIN_PX = 150;

/**
 * Caramel: mark the document while the on-screen keyboard is open. The
 * keyboard covers the home indicator, so the bottom safe area is dropped then
 * (see SafeArea.css.ts) instead of leaving a gap above the keyboard.
 */
export function useKeyboardOpenClass() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return undefined;
    const update = () => {
      const open = window.innerHeight - vv.height > KEYBOARD_MIN_PX;
      document.documentElement.classList.toggle('cm-keyboard-open', open);
    };
    update();
    vv.addEventListener('resize', update);
    return () => {
      vv.removeEventListener('resize', update);
      document.documentElement.classList.remove('cm-keyboard-open');
    };
  }, []);
}
