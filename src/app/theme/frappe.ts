/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Catppuccin Frappé palette.
Colors from https://catppuccin.com/palette/ (@catppuccin/palette 1.8.0),
Copyright (c) 2021 Catppuccin, MIT License:

  Permission is hereby granted, free of charge, to any person obtaining a copy
  of this software and associated documentation files (the "Software"), to deal
  in the Software without restriction, including without limitation the rights
  to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
  copies of the Software, and to permit persons to whom the Software is
  furnished to do so, subject to the following conditions:

  The above copyright notice and this permission notice shall be included in all
  copies or substantial portions of the Software.

  THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
  IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
  FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
  AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
  LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
  SOFTWARE.
*/

export const frappe = {
  rosewater: '#F2D5CF',
  flamingo: '#EEBEBE',
  pink: '#F4B8E4',
  mauve: '#CA9EE6',
  red: '#E78284',
  maroon: '#EA999C',
  peach: '#EF9F76',
  yellow: '#E5C890',
  green: '#A6D189',
  teal: '#81C8BE',
  sky: '#99D1DB',
  sapphire: '#85C1DC',
  blue: '#8CAAEE',
  lavender: '#BABBF1',
  text: '#C6D0F5',
  subtext1: '#B5BFE2',
  subtext0: '#A5ADCE',
  overlay2: '#949CBB',
  overlay1: '#838BA7',
  overlay0: '#737994',
  surface2: '#626880',
  surface1: '#51576D',
  surface0: '#414559',
  base: '#303446',
  mantle: '#292C3C',
  crust: '#232634',
} as const;

export type FrappeColorName = keyof typeof frappe;

export const frappeColorNames = Object.keys(frappe) as FrappeColorName[];

/** Display names of the Frappé colors (the original Catppuccin names). */
export const frappeLabels: Record<FrappeColorName, string> = {
  rosewater: 'Rosewater',
  flamingo: 'Flamingo',
  pink: 'Pink',
  mauve: 'Mauve',
  red: 'Red',
  maroon: 'Maroon',
  peach: 'Peach',
  yellow: 'Yellow',
  green: 'Green',
  teal: 'Teal',
  sky: 'Sky',
  sapphire: 'Sapphire',
  blue: 'Blue',
  lavender: 'Lavender',
  text: 'Text',
  subtext1: 'Subtext 1',
  subtext0: 'Subtext 0',
  overlay2: 'Overlay 2',
  overlay1: 'Overlay 1',
  overlay0: 'Overlay 0',
  surface2: 'Surface 2',
  surface1: 'Surface 1',
  surface0: 'Surface 0',
  base: 'Base',
  mantle: 'Mantle',
  crust: 'Crust',
};

export const isFrappeColorName = (value: unknown): value is FrappeColorName =>
  typeof value === 'string' && value in frappe;
