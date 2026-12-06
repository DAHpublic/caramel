/*
Cinny Project
Copyright 2021-present Ajay Bura
SPDX-License-Identifier: AGPL-3.0-only
https://cinny.in

Please see LICENSE file in root of repository for full details.
*/

import { WritableAtom } from 'jotai';
import { atomWithLocalStorage } from './utils/atomWithLocalStorage';
import { getLocalStorageItem, setLocalStorageItem } from '../../client/localStorage';
import { CustomThemeConfig, migrateThemeId } from '../theme/palettes';

export type DateFormat =
  | 'DD.MM.YYYY'
  | 'D MMM YYYY'
  | 'DD/MM/YYYY'
  | 'MM/DD/YYYY'
  | 'YYYY/MM/DD'
  | 'YYYY-MM-DD'
  | '';
export type MessageSpacing = '0' | '100' | '200' | '300' | '400' | '500';
export enum MessageLayout {
  Modern = 0,
  Compact = 1,
  Bubble = 2,
}

/**
 * Caramel: what opens when the app starts.
 * - `last`: the channel or chat that was open last time
 * - `overview`: the home overview
 * - `room`: a fixed channel in a server (see `startRoom`)
 */
export type StartPage = 'last' | 'overview' | 'room';
export type StartRoom = {
  spaceId: string;
  roomId: string;
};

export interface Settings {
  themeId?: string;
  useSystemTheme: boolean;
  lightThemeId?: string;
  darkThemeId?: string;
  /** Caramel: the user's own theme, built from Catppuccin Frappé colors. */
  customTheme?: CustomThemeConfig;
  monochromeMode?: boolean;
  isMarkdown: boolean;
  editorToolbar: boolean;
  threadEditorToolbar: boolean;
  twitterEmoji: boolean;
  pageZoom: number;
  hideActivity: boolean;
  roomListShowAvatar: boolean;
  roomListByActivity: boolean;

  isPeopleDrawer: boolean;
  /** Caramel: member list in direct messages, closed by default like Discord. */
  isPeopleDrawerDirect?: boolean;
  memberSortFilterIndex: number;
  enterForNewline: boolean;
  messageLayout: MessageLayout;
  bubbleOwnRight?: boolean;
  messageSpacing: MessageSpacing;
  mediaAutoLoad: boolean;
  urlPreview: boolean;
  encUrlPreview: boolean;
  showHiddenEvents: boolean;
  legacyUsernameColor: boolean;

  showNotifications: boolean;
  isNotificationSounds: boolean;

  hour24Clock: boolean;
  dateFormatString: string;

  developerTools: boolean;

  startPage?: StartPage;
  startRoom?: StartRoom;
  /** Caramel: set once the start page default moved from `last` to `overview`. */
  startPageV2?: boolean;
}

const defaultSettings: Settings = {
  themeId: 'discord-theme',
  useSystemTheme: false,
  lightThemeId: undefined,
  darkThemeId: undefined,
  customTheme: undefined,
  monochromeMode: false,
  isMarkdown: true,
  editorToolbar: false,
  threadEditorToolbar: false,
  twitterEmoji: false,
  pageZoom: 100,
  hideActivity: false,
  roomListShowAvatar: false,
  roomListByActivity: false,

  isPeopleDrawer: true,
  isPeopleDrawerDirect: false,
  memberSortFilterIndex: 0,
  enterForNewline: false,
  messageLayout: 0,
  bubbleOwnRight: false,
  messageSpacing: '400',
  mediaAutoLoad: true,
  urlPreview: true,
  encUrlPreview: false,
  showHiddenEvents: false,
  legacyUsernameColor: false,

  showNotifications: true,
  isNotificationSounds: true,

  hour24Clock: true,
  dateFormatString: 'DD.MM.YYYY',

  developerTools: false,

  startPage: 'overview',
  startRoom: undefined,
  startPageV2: true,
};

/**
 * Caramel: the start page used to default to `last` (and that default was
 * saved along with every other setting). The home overview is the start page
 * now, so settings from before that change open the overview once again;
 * a fixed channel (`room`) stays as chosen.
 */
export const resolveStartPage = (settings: Partial<Settings>): StartPage => {
  if (!settings.startPageV2) {
    return settings.startPage === 'room' ? 'room' : 'overview';
  }
  return settings.startPage ?? 'overview';
};

const STORAGE_KEY = 'settings';
const getStoreKey = (userId: string): string => `${STORAGE_KEY}${userId}`;

export type SettingsAtom = WritableAtom<Settings, [Settings], void>;

export const makeSettingsAtom = (userId: string): SettingsAtom => {
  const settingsAtom = atomWithLocalStorage<Settings>(
    getStoreKey(userId),
    (key) => {
      // migrate from settings item without username postfix
      const migrateSettings = getLocalStorageItem<Settings>(STORAGE_KEY, defaultSettings);
      if (migrateSettings !== defaultSettings) {
        setLocalStorageItem(key, migrateSettings);
        localStorage.removeItem(STORAGE_KEY);
      }
      // end of migration

      const settings = getLocalStorageItem<Settings>(key, migrateSettings);
      // Caramel: "Venyl" became "Schokolade"; carry the stored choice over.
      const themeId = migrateThemeId(settings.themeId);
      const lightThemeId = migrateThemeId(settings.lightThemeId);
      const darkThemeId = migrateThemeId(settings.darkThemeId);
      if (
        themeId !== settings.themeId ||
        lightThemeId !== settings.lightThemeId ||
        darkThemeId !== settings.darkThemeId ||
        !settings.startPageV2
      ) {
        const migrated = {
          ...settings,
          themeId,
          lightThemeId,
          darkThemeId,
          startPage: resolveStartPage(settings),
          startPageV2: true,
        };
        setLocalStorageItem(key, migrated);
        return migrated;
      }
      return settings;
    },
    (key, settings) => {
      setLocalStorageItem(key, settings);
    }
  );

  return settingsAtom;
};

/** Read a user's settings outside React, e.g. before the client is loaded. */
export const readStoredSettings = (userId: string): Partial<Settings> => {
  try {
    return getLocalStorageItem<Partial<Settings>>(getStoreKey(userId), {}) ?? {};
  } catch {
    return {};
  }
};

export const clearSettingsStore = (userId: string) => {
  localStorage.removeItem(getStoreKey(userId));
};
