import { globalStyle, style } from '@vanilla-extract/css';
import { color, config, toRem } from 'folds';

const Line = toRem(2);

export const DnDItem = style({
  position: 'relative',
  selectors: {
    '&[data-dragging=true]': {
      opacity: config.opacity.P300,
    },
    '&[data-drop-edge]::after': {
      content: '',
      position: 'absolute',
      left: config.space.S200,
      right: config.space.S200,
      height: Line,
      borderRadius: Line,
      backgroundColor: color.Primary.Main,
      pointerEvents: 'none',
      zIndex: 1,
    },
    '&[data-drop-edge=top]::after': {
      top: `calc(${Line} / -2)`,
    },
    '&[data-drop-edge=bottom]::after': {
      bottom: `calc(${Line} / -2)`,
    },
    '&[data-drop-edge=inside]::after': {
      bottom: 0,
    },
    '&[data-drop-edge=inside]': {
      backgroundColor: color.Primary.Container,
      borderRadius: config.radii.R400,
    },
  },
});

// images inside a row would start their own (native) drag instead of the row's
globalStyle(`${DnDItem} img`, {
  WebkitUserDrag: 'none',
} as Record<string, string>);
