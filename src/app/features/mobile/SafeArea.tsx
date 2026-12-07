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

/**
 * Page background: `base` repeats over the whole canvas (so the columns run on
 * behind the home indicator and into any area outside the app), `top` covers
 * the status bar area.
 */
const layers = (top: string, base: string): string =>
  [
    // a banner at the very top (see SafeArea.css.ts) takes over the top strip
    `var(--cm-safe-top-banner, ${top}) left top / 100% calc(var(--safe-top) + 1px) no-repeat`,
    `${base} left top / 100% 100% repeat-y`,
  ].join(', ');

/**
 * Caramel: let the server rail, channel list, user panel and chat run on into
 * the safe areas (status bar on top, home indicator below) by painting the
 * page background in their colours. No UI is drawn there, only colour.
 */
export function useSafeAreaBackground() {
  const screenSize = useScreenSizeContext();
  const navListRoute = useIsNavListRoute();
  const mobile = screenSize === ScreenSize.Mobile;

  let background: string;
  if (mobile && !navListRoute) {
    // a channel / page is open full screen: header on top, composer below
    background = layers(solid(SURFACE), solid(SURFACE));
  } else if (mobile) {
    background = layers(
      columns([
        [RAIL, RAIL_END],
        [NAV_HEADER, undefined],
      ]),
      columns([
        [RAIL, RAIL_END],
        [PANEL, undefined],
      ])
    );
  } else {
    background = layers(
      columns([
        [RAIL, RAIL_END],
        [NAV_HEADER, NAV_END],
        [SURFACE, undefined],
      ]),
      columns([
        [RAIL, RAIL_END],
        [PANEL, NAV_END],
        [SURFACE, undefined],
      ])
    );
  }

  useEffect(() => {
    // The theme variables it refers to are defined on <html>, so set it there.
    const html = document.documentElement;
    html.style.setProperty('--cm-safe-bg', background);
    return () => {
      html.style.removeProperty('--cm-safe-bg');
    };
  }, [background]);
}

const KEYBOARD_MIN_PX = 150;
/** The iOS viewport bug lacks about the status bar height; never correct more. */
const MAX_MISSING_PX = 80;

const isIOSStandalone = (): boolean =>
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/**
 * Caramel: viewport fixes for phones, set as attributes / variables on <html>
 * (used by SafeArea.css.ts and index.css):
 * - `data-keyboard-open` while the on-screen keyboard is open. It covers the
 *   home indicator, so the bottom safe area is dropped then.
 * - `data-ios-standalone` in the installed iOS web app.
 * - `--app-height`: iOS 26 Home Screen web apps report a viewport that is
 *   shorter than the screen by the status bar height, which leaves an empty
 *   band at the bottom. There the app is sized to the full screen instead.
 */
export function useViewportFixes() {
  useEffect(() => {
    const html = document.documentElement;
    const iosStandalone = isIOSStandalone();
    html.toggleAttribute('data-ios-standalone', iosStandalone);

    const vv = window.visualViewport;
    const screenHeight = (): number => Math.max(window.screen.width, window.screen.height);
    const portrait = (): boolean => window.innerHeight > window.innerWidth;

    // How much taller the screen is than the viewport iOS reports. Measured
    // only while no override is applied: with the override in place iOS may
    // report the taller height, and re-measuring then would switch the
    // override off and on again in a loop (the app would jitter).
    let missing = 0;
    let applied = false;
    const measure = () => {
      if (applied) return;
      const gap = screenHeight() - window.innerHeight;
      missing = iosStandalone && portrait() && gap > 1 && gap <= MAX_MISSING_PX ? gap : 0;
    };

    const update = () => {
      // iOS can switch to the short viewport later (e.g. after the app comes
      // back from the background), so look again as long as no override is set.
      measure();
      const fullHeight = applied ? screenHeight() : window.innerHeight;
      const keyboardOpen = !!vv && fullHeight - vv.height > KEYBOARD_MIN_PX + missing;
      if (html.hasAttribute('data-keyboard-open') !== keyboardOpen) {
        html.toggleAttribute('data-keyboard-open', keyboardOpen);
      }

      const apply = missing > 0 && portrait() && !keyboardOpen;
      if (apply === applied) return;
      applied = apply;
      if (apply) html.style.setProperty('--app-height', `${screenHeight()}px`);
      else html.style.removeProperty('--app-height');
    };

    const handleOrientation = () => {
      // start over: drop the override, then measure the new orientation
      applied = false;
      html.style.removeProperty('--app-height');
      window.setTimeout(update, 300);
    };

    update();
    vv?.addEventListener('resize', update);
    window.addEventListener('resize', update);
    window.addEventListener('pageshow', update);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('orientationchange', handleOrientation);
    return () => {
      vv?.removeEventListener('resize', update);
      window.removeEventListener('resize', update);
      window.removeEventListener('pageshow', update);
      document.removeEventListener('visibilitychange', update);
      window.removeEventListener('orientationchange', handleOrientation);
      html.removeAttribute('data-keyboard-open');
      html.removeAttribute('data-ios-standalone');
      html.style.removeProperty('--app-height');
    };
  }, []);
}
