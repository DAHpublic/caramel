/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Access to Element Call's media settings.

The embedded Element Call is served from the same origin as Caramel, so it
shares our localStorage. Element Call stores its settings as
`matrix-setting-<name>` (JSON encoded) and reads them when the call widget
loads. Writing them here before joining lets the user pick the microphone,
speaker and audio processing in Caramel's own UI. Element Call writes the same
keys when the user changes devices inside the call, which reaches us as a
`storage` event (the iframe is a different window).
*/

import { useCallback, useEffect, useState } from 'react';

export enum ElementCallSetting {
  AudioInput = 'audio-input',
  AudioOutput = 'audio-output',
  VideoInput = 'video-input',
  EchoCancellation = 'echo-cancellation',
  NoiseSuppression = 'noise-suppression',
  AutoGainControl = 'auto-gain-control',
}

type SettingValue = {
  [ElementCallSetting.AudioInput]: string | undefined;
  [ElementCallSetting.AudioOutput]: string | undefined;
  [ElementCallSetting.VideoInput]: string | undefined;
  [ElementCallSetting.EchoCancellation]: boolean;
  [ElementCallSetting.NoiseSuppression]: boolean;
  [ElementCallSetting.AutoGainControl]: boolean;
};

const DEFAULTS: SettingValue = {
  [ElementCallSetting.AudioInput]: undefined,
  [ElementCallSetting.AudioOutput]: undefined,
  [ElementCallSetting.VideoInput]: undefined,
  [ElementCallSetting.EchoCancellation]: true,
  [ElementCallSetting.NoiseSuppression]: true,
  [ElementCallSetting.AutoGainControl]: true,
};

const CHANGE_EVENT = 'caramel-ec-setting';

const storageKey = (setting: ElementCallSetting) => `matrix-setting-${setting}`;

export function getElementCallSetting<K extends ElementCallSetting>(setting: K): SettingValue[K] {
  try {
    const raw = localStorage.getItem(storageKey(setting));
    if (raw === null) return DEFAULTS[setting];
    const value = JSON.parse(raw);
    return (value ?? DEFAULTS[setting]) as SettingValue[K];
  } catch {
    return DEFAULTS[setting];
  }
}

export function setElementCallSetting<K extends ElementCallSetting>(
  setting: K,
  value: SettingValue[K]
): void {
  try {
    if (value === undefined) {
      localStorage.removeItem(storageKey(setting));
    } else {
      localStorage.setItem(storageKey(setting), JSON.stringify(value));
    }
  } catch {
    // storage unavailable (private mode) – the call falls back to defaults
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: setting }));
}

export function useElementCallSetting<K extends ElementCallSetting>(
  setting: K
): [SettingValue[K], (value: SettingValue[K]) => void] {
  const [value, setValue] = useState<SettingValue[K]>(() => getElementCallSetting(setting));

  useEffect(() => {
    const refresh = () => setValue(getElementCallSetting(setting));
    const onStorage = (evt: StorageEvent) => {
      if (evt.key === null || evt.key === storageKey(setting)) refresh();
    };
    const onLocalChange = (evt: Event) => {
      if ((evt as CustomEvent<ElementCallSetting>).detail === setting) refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener(CHANGE_EVENT, onLocalChange);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener(CHANGE_EVENT, onLocalChange);
    };
  }, [setting]);

  const update = useCallback(
    (newValue: SettingValue[K]) => setElementCallSetting(setting, newValue),
    [setting]
  );

  return [value, update];
}
