/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Segmented live level meter for the selected microphone.
*/

import React, { useCallback, useEffect, useRef } from 'react';
import classNames from 'classnames';
import { useMicrophoneLevel } from '../../hooks/useMediaDevices';
import { MicrophoneStatus } from '../../plugins/call/microphoneMonitor';
import * as css from './AudioSettings.css';
import { t } from '../../i18n';

type MicLevelMeterProps = {
  deviceId?: string;
  /** false = mic muted, the meter stays empty and the device is released */
  active: boolean;
  size?: keyof typeof css.MeterSize;
  segments?: number;
  className?: string;
  onStatus?: (status: MicrophoneStatus | 'off', label?: string) => void;
  /** called whenever the level crosses the speaking threshold */
  onSpeakingChange?: (speaking: boolean) => void;
};

export const SPEAKING_THRESHOLD = 0.3;

export function MicLevelMeter({
  deviceId,
  active,
  size = 'medium',
  segments = 20,
  className,
  onStatus,
  onSpeakingChange,
}: MicLevelMeterProps) {
  const meterRef = useRef<HTMLDivElement>(null);
  const speakingRef = useRef(false);
  const onSpeakingRef = useRef(onSpeakingChange);
  onSpeakingRef.current = onSpeakingChange;

  const handleLevel = useCallback(
    (level: number) => {
      const meter = meterRef.current;
      if (meter) {
        const lit = Math.round(level * segments);
        const { children } = meter;
        for (let i = 0; i < children.length; i += 1) {
          const seg = children[i] as HTMLElement;
          if (i >= lit) {
            seg.removeAttribute('data-lit');
          } else {
            const pos = i / segments;
            let tone = 'high';
            if (pos < 0.6) tone = 'low';
            else if (pos < 0.85) tone = 'mid';
            seg.setAttribute('data-lit', tone);
          }
        }
      }
      const speaking = level >= SPEAKING_THRESHOLD;
      if (speaking !== speakingRef.current) {
        speakingRef.current = speaking;
        onSpeakingRef.current?.(speaking);
      }
    },
    [segments]
  );

  const { status, label } = useMicrophoneLevel(deviceId, active, handleLevel);

  const onStatusRef = useRef(onStatus);
  onStatusRef.current = onStatus;
  useEffect(() => {
    onStatusRef.current?.(status, label);
  }, [status, label]);

  return (
    <div
      ref={meterRef}
      className={classNames(css.Meter, css.MeterSize[size], !active && css.MeterOff, className)}
      role="img"
      aria-label={t('Microphone level')}
    >
      {Array.from({ length: segments }, (_, i) => (
        <span key={i} className={css.MeterSegment} />
      ))}
    </div>
  );
}
