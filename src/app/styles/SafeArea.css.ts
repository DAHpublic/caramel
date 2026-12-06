import { globalStyle } from '@vanilla-extract/css';
import { color } from 'folds';

/**
 * Caramel: safe areas for phones with a notch / Dynamic Island and rounded
 * corners. With `viewport-fit=cover` (index.html) and the translucent status
 * bar of the installed PWA, the page is drawn edge to edge. Every piece of UI
 * stays inside the safe area (padding on #root), while the backgrounds of the
 * server rail, the channel list and the chat run on to the screen edges: the
 * page background (`--cm-safe-bg`, see `useSafeAreaBackground`) continues
 * those columns behind the status bar and the home indicator.
 *
 * The insets are exposed as variables so components (and tests) can use them.
 */
globalStyle(':root', {
  vars: {
    '--safe-top': 'env(safe-area-inset-top, 0px)',
    '--safe-right': 'env(safe-area-inset-right, 0px)',
    '--safe-bottom': 'env(safe-area-inset-bottom, 0px)',
    '--safe-left': 'env(safe-area-inset-left, 0px)',
  },
});

// iOS 26 draws a blurred, darkened edge effect below the status bar of Home
// Screen web apps that reaches well past the safe area (WebKit bug 301994).
// In the installed iOS app the top is therefore a fixed, plain status bar
// (see the end of this file) that is tall enough to take the whole effect.
// Measured on iPhone screenshots: the effect fades out about 38pt below the
// safe area. 28px plus the empty top padding of the headers and the server
// rail (12px or more) keeps all text and icons below it.
const IOS_STATUS_BAR_EXTRA = '28px';
globalStyle(':root[data-ios-standalone]', {
  vars: {
    '--safe-top': `calc(env(safe-area-inset-top, 0px) + ${IOS_STATUS_BAR_EXTRA})`,
  },
});

// While the on-screen keyboard is open the home indicator is hidden behind it,
// so the bottom inset would only leave an empty gap above the keyboard.
globalStyle(':root[data-keyboard-open]', {
  vars: {
    '--safe-bottom': '0px',
  },
});

// The page background is painted on the whole canvas, so it also fills any
// area outside the app. (Its height, `--app-height`, is set in index.css.)
globalStyle('html', {
  background: `var(--cm-safe-bg, ${color.Background.Container})`,
});

globalStyle('#root', {
  paddingTop: 'var(--safe-top)',
  paddingRight: 'var(--safe-right)',
  paddingBottom: 'var(--safe-bottom)',
  paddingLeft: 'var(--safe-left)',
});

// A banner at the very top of the app continues up into the status bar area.
// (Mirrors the banners' ContainerColor; the later rule wins when both show,
// matching their order on screen.)
const banner = (c: string) => `linear-gradient(${c}, ${c})`;
globalStyle(':root:has([data-safe-top-banner="SurfaceVariant"])', {
  vars: { '--cm-safe-top-banner': banner(color.SurfaceVariant.Container) },
});
globalStyle(':root:has([data-safe-top-banner="Primary"])', {
  vars: { '--cm-safe-top-banner': banner(color.Primary.Container) },
});

// Installed iOS app: one plain status bar in the colour of the server rail,
// whatever is below it (banners included). Comes last so it wins.
globalStyle(':root[data-ios-standalone]', {
  vars: { '--cm-safe-top-banner': banner(`var(--cm-rail, ${color.Background.Container})`) },
});

// Dialogs and full screen views (settings, image viewer, …) are rendered into
// #portalContainer, outside #root. Their dimmed backdrop (absolutely
// positioned) still covers the whole screen, but the dialog itself stays
// inside the safe area. Tooltips are skipped: folds positions them with
// inline styles, and padding would shift them.
globalStyle('#portalContainer > :not([style])', {
  // follow --app-height (see SafeArea.tsx) instead of the reported viewport
  bottom: 'auto',
  height: 'var(--app-height, 100%)',
  paddingTop: 'var(--safe-top)',
  paddingRight: 'var(--safe-right)',
  paddingBottom: 'var(--safe-bottom)',
  paddingLeft: 'var(--safe-left)',
});
