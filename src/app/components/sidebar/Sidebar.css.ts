/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { createVar, globalStyle, style } from '@vanilla-extract/css';
import { recipe, RecipeVariants } from '@vanilla-extract/recipes';
import { color, config, DefaultReset, Disabled, FocusOutline, toRem } from 'folds';
import { ContainerColor } from '../../styles/ContainerColor.css';

export const Sidebar = style([
  DefaultReset,
  {
    width: toRem(72),
    backgroundColor: `var(--cm-rail, ${color.Background.Container})`,

    display: 'flex',
    flexDirection: 'column',
    color: color.Background.OnContainer,
  },
]);

export const SidebarStack = style([
  DefaultReset,
  {
    width: '100%',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    gap: config.space.S300,
    padding: `${config.space.S300} 0`,
  },
]);

const DropLineDist = createVar();
export const DropTarget = style({
  vars: {
    [DropLineDist]: toRem(-8),
  },

  selectors: {
    '&[data-inside-folder=true]': {
      vars: {
        [DropLineDist]: toRem(-6),
      },
    },
    '&[data-drop-child=true]': {
      outline: `${config.borderWidth.B700} solid ${color.Success.Main}`,
      borderRadius: config.radii.R400,
    },
    '&[data-drop-above=true]::after, &[data-drop-below=true]::after': {
      content: '',
      display: 'block',
      position: 'absolute',
      left: toRem(0),
      width: '100%',
      height: config.borderWidth.B700,
      backgroundColor: color.Success.Main,
    },
    '&[data-drop-above=true]::after': {
      top: DropLineDist,
    },
    '&[data-drop-below=true]::after': {
      bottom: DropLineDist,
    },
  },
});

/*
 * Caramel: Discord-style rail item. A white pill on the left edge grows on
 * hover (20px) and for the selected server (40px). The avatar morphs from a
 * circle into a rounded square on hover / when selected (see globalStyles below).
 */
export const SidebarItem = recipe({
  base: [
    DefaultReset,
    {
      minWidth: toRem(48),
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',

      selectors: {
        '&::before': {
          content: '',
          position: 'absolute',
          left: toRem(-12),
          width: toRem(4),
          height: toRem(0),
          opacity: 0,
          borderRadius: `0 ${toRem(4)} ${toRem(4)} 0`,
          background: 'var(--cm-rail-pill, CurrentColor)',
          transition: 'height 160ms ease-out, opacity 160ms ease-out',
        },
        '&[data-rail-unread=true]::before': {
          opacity: 1,
          height: toRem(8),
        },
        '&:hover::before': {
          opacity: 1,
          height: toRem(20),
        },
      },
    },
    Disabled,
    DropTarget,
  ],
  variants: {
    active: {
      true: {
        selectors: {
          '&::before, &:hover::before, &[data-rail-unread=true]::before': {
            opacity: 1,
            height: toRem(40),
          },
        },
      },
    },
  },
});
export type SidebarItemVariants = RecipeVariants<typeof SidebarItem>;

export const SidebarItemBadge = recipe({
  base: [
    DefaultReset,
    {
      pointerEvents: 'none',
      position: 'absolute',
      zIndex: 1,
      lineHeight: 0,
    },
  ],
  variants: {
    hasCount: {
      // Caramel: count badges sit top-right with a ring in the rail color,
      // so they read as "cut out" of the server icon like Discord's.
      true: {
        top: toRem(-4),
        right: toRem(-4),
        borderRadius: toRem(999),
        boxShadow: `0 0 0 ${toRem(3)} var(--cm-rail, ${color.Background.Container})`,
      },
      false: {
        top: toRem(-2),
        right: toRem(-2),
        borderRadius: toRem(999),
        boxShadow: `0 0 0 ${toRem(3)} var(--cm-rail, ${color.Background.Container})`,
      },
    },
  },
  defaultVariants: {
    hasCount: false,
  },
});
export type SidebarItemBadgeVariants = RecipeVariants<typeof SidebarItemBadge>;

export const SidebarAvatar = recipe({
  base: [
    {
      selectors: {
        'button&': {
          cursor: 'pointer',
        },
      },
    },
  ],
  variants: {
    size: {
      '200': {
        width: toRem(16),
        height: toRem(16),
        fontSize: toRem(10),
        lineHeight: config.lineHeight.T200,
        letterSpacing: config.letterSpacing.T200,
      },
      '300': {
        width: toRem(34),
        height: toRem(34),
      },
      '400': {
        width: toRem(48),
        height: toRem(48),
      },
    },
    outlined: {
      true: {
        // Caramel: icon tabs (home, DMs, explore, create, ...) sit on a filled
        // circle like Discord's instead of an outlined one.
        backgroundColor: color.Surface.Container,
        color: color.Surface.OnContainer,
      },
    },
  },
  defaultVariants: {
    size: '400',
  },
});
export type SidebarAvatarVariants = RecipeVariants<typeof SidebarAvatar>;

export const SidebarFolder = recipe({
  base: [
    ContainerColor({ variant: 'Background' }),
    {
      padding: config.space.S100,
      width: toRem(48),
      minHeight: toRem(48),
      display: 'flex',
      flexWrap: 'wrap',
      outline: `${config.borderWidth.B300} solid ${color.Background.ContainerLine}`,
      position: 'relative',

      selectors: {
        'button&': {
          cursor: 'pointer',
        },
      },
    },
    FocusOutline,
    DropTarget,
  ],
  variants: {
    state: {
      Close: {
        gap: toRem(2),
        borderRadius: config.radii.R400,
      },
      Open: {
        paddingLeft: 0,
        paddingRight: 0,
        flexDirection: 'column',
        alignItems: 'center',
        gap: config.space.S200,
        borderRadius: config.radii.R500,
      },
    },
  },
  defaultVariants: {
    state: 'Close',
  },
});
export type SidebarFolderVariants = RecipeVariants<typeof SidebarFolder>;

export const SidebarFolderDropTarget = recipe({
  base: {
    width: '100%',
    height: toRem(8),
    position: 'absolute',
    left: 0,
  },
  variants: {
    position: {
      Top: {
        top: toRem(-4),
      },
      Bottom: {
        bottom: toRem(-4),
      },
    },
  },
});
export type SidebarFolderDropTargetVariants = RecipeVariants<typeof SidebarFolderDropTarget>;

/* ---------- Caramel: Discord rail avatar morph ---------- */
export const RailAvatar = style({
  transition: 'border-radius 160ms ease-out, background-color 160ms ease-out, color 160ms ease-out',
});
export const RailAvatarGreen = style({});

globalStyle(`${Sidebar} ${RailAvatar}`, {
  borderRadius: '50%',
});
globalStyle(
  `${Sidebar} :hover > ${RailAvatar}, ${Sidebar} [data-rail-active=true] > ${RailAvatar}, ${Sidebar} ${RailAvatar}[aria-pressed=true]`,
  {
    borderRadius: toRem(16),
  }
);
globalStyle(
  `${Sidebar} :hover > ${RailAvatar}[data-rail-icon=true], ${Sidebar} [data-rail-active=true] > ${RailAvatar}[data-rail-icon=true]`,
  {
    backgroundColor: color.Primary.Main,
    color: color.Primary.OnMain,
  }
);
globalStyle(`${Sidebar} ${RailAvatarGreen}[data-rail-icon=true]`, {
  color: color.Success.Main,
});
globalStyle(
  `${Sidebar} :hover > ${RailAvatarGreen}[data-rail-icon=true], ${Sidebar} [data-rail-active=true] > ${RailAvatarGreen}[data-rail-icon=true]`,
  {
    backgroundColor: color.Success.Main,
    color: color.Success.OnMain,
  }
);
