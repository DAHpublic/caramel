import { globalStyle } from '@vanilla-extract/css';
import { color } from 'folds';

/**
 * Caramel: safe areas for phones with a notch / Dynamic Island and rounded
 * corners. With `viewport-fit=cover` (index.html) and the translucent status
 * bar of the installed PWA, the page is drawn edge to edge. We keep every
 * piece of UI inside the safe area by padding #root, and paint the padding
 * strips in the colours of the UI next to them (see `useSafeAreaBackground`),
 * so the status bar and the home indicator sit on a calm, solid background
 * instead of on top of (blurred) UI.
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

// While the on-screen keyboard is open the home indicator is hidden behind it,
// so the bottom inset would only leave an empty gap above the keyboard.
globalStyle(':root.cm-keyboard-open', {
  vars: {
    '--safe-bottom': '0px',
  },
});

globalStyle('#root', {
  paddingTop: 'var(--safe-top)',
  paddingRight: 'var(--safe-right)',
  paddingBottom: 'var(--safe-bottom)',
  paddingLeft: 'var(--safe-left)',
  background: `var(--cm-safe-bg, ${color.Background.Container})`,
});

// A banner at the very top of the app continues up into the status bar area.
// (Mirrors the banners' ContainerColor; the later rule wins when both show,
// matching their order on screen.)
const banner = (c: string) => `linear-gradient(${c}, ${c})`;
globalStyle('#root:has([data-safe-top-banner="SurfaceVariant"])', {
  vars: { '--cm-safe-top-banner': banner(color.SurfaceVariant.Container) },
});
globalStyle('#root:has([data-safe-top-banner="Primary"])', {
  vars: { '--cm-safe-top-banner': banner(color.Primary.Container) },
});

// Dialogs and full screen views (settings, image viewer, …) are rendered into
// #portalContainer, outside #root. Their dimmed backdrop (absolutely
// positioned) still covers the whole screen, but the dialog itself stays
// inside the safe area. Tooltips are skipped: folds positions them with
// inline styles, and padding would shift them.
globalStyle('#portalContainer > :not([style])', {
  paddingTop: 'var(--safe-top)',
  paddingRight: 'var(--safe-right)',
  paddingBottom: 'var(--safe-bottom)',
  paddingLeft: 'var(--safe-left)',
});
