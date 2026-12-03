/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only
*/

import { useEffect, useRef, useState } from 'react';
import {
  MicrophoneLevel,
  MicrophoneStatus,
  subscribeMicrophoneLevel,
} from '../plugins/call/microphoneMonitor';

export type MediaDeviceOption = {
  deviceId: string;
  label: string;
};

/**
 * Lists the media devices of a kind and keeps the list up to date when devices
 * are plugged in or out. Labels are only exposed by the browser once the user
 * granted the permission, so `refreshKey` can be bumped after a successful
 * getUserMedia call to re-read them.
 */
export function useMediaDevices(kind: MediaDeviceKind, refreshKey?: unknown): MediaDeviceOption[] {
  const [devices, setDevices] = useState<MediaDeviceOption[]>([]);

  useEffect(() => {
    const { mediaDevices } = navigator;
    if (!mediaDevices?.enumerateDevices) return undefined;
    let cancelled = false;

    const load = () => {
      mediaDevices
        .enumerateDevices()
        .then((list) => {
          if (cancelled) return;
          let unnamed = 0;
          setDevices(
            list
              .filter((d) => d.kind === kind && d.deviceId !== '')
              .filter((d) => d.deviceId !== 'communications')
              .map((d) => {
                if (d.label) return { deviceId: d.deviceId, label: d.label };
                unnamed += 1;
                return { deviceId: d.deviceId, label: `Device ${unnamed}` };
              })
          );
        })
        .catch(() => undefined);
    };

    load();
    mediaDevices.addEventListener?.('devicechange', load);
    return () => {
      cancelled = true;
      mediaDevices.removeEventListener?.('devicechange', load);
    };
  }, [kind, refreshKey]);

  return devices;
}

/**
 * Status of the microphone monitor plus a callback that receives the level
 * ~30 times per second. The level is delivered through the callback instead of
 * React state so meters can update the DOM without re-rendering.
 */
export function useMicrophoneLevel(
  deviceId: string | undefined,
  enabled: boolean,
  onLevel?: (level: number) => void
): { status: MicrophoneStatus | 'off'; label?: string } {
  const [state, setState] = useState<{ status: MicrophoneStatus | 'off'; label?: string }>({
    status: 'off',
  });
  const onLevelRef = useRef(onLevel);
  onLevelRef.current = onLevel;

  useEffect(() => {
    if (!enabled) {
      setState({ status: 'off' });
      onLevelRef.current?.(0);
      return undefined;
    }

    const unsubscribe = subscribeMicrophoneLevel(deviceId, (value: MicrophoneLevel) => {
      setState((s) =>
        s.status === value.status && s.label === value.label
          ? s
          : { status: value.status, label: value.label }
      );
      onLevelRef.current?.(value.level);
    });
    return () => {
      unsubscribe();
      onLevelRef.current?.(0);
    };
  }, [deviceId, enabled]);

  return state;
}

/** Whether HTMLMediaElement.setSinkId (choosing the speaker) is supported. */
export const audioOutputSelectionSupported = (): boolean =>
  typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
