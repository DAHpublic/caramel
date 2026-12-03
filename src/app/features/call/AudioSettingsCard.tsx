/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Voice settings for calls: choose microphone and speaker, see the live level of
the selected microphone, and toggle the audio processing. The choices are
handed to Element Call through its own settings (see mediaSettings.ts).
*/

import React, { MouseEventHandler, ReactNode, useEffect, useState } from 'react';
import {
  Box,
  Button,
  config,
  Icon,
  Icons,
  Menu,
  MenuItem,
  PopOut,
  RectCords,
  Switch,
  Text,
} from 'folds';
import FocusTrap from 'focus-trap-react';
import { SequenceCard } from '../../components/sequence-card';
import { stopPropagation } from '../../utils/keyboard';
import {
  audioOutputSelectionSupported,
  MediaDeviceOption,
  useMediaDevices,
} from '../../hooks/useMediaDevices';
import { ElementCallSetting, useElementCallSetting } from '../../plugins/call/mediaSettings';
import { MicrophoneStatus } from '../../plugins/call/microphoneMonitor';
import { MicLevelMeter } from './MicLevelMeter';
import * as css from './AudioSettings.css';
import { t } from '../../i18n';

type DeviceSelectProps = {
  label: string;
  icon: typeof Icons[keyof typeof Icons];
  devices: MediaDeviceOption[];
  value?: string;
  onChange: (deviceId: string | undefined) => void;
};
function DeviceSelect({ label, icon, devices, value, onChange }: DeviceSelectProps) {
  const [anchor, setAnchor] = useState<RectCords>();
  const selected = devices.find((d) => d.deviceId === value);
  const current = selected?.label ?? t('System default');

  const handleOpen: MouseEventHandler<HTMLButtonElement> = (evt) => {
    setAnchor(evt.currentTarget.getBoundingClientRect());
  };
  const choose = (deviceId: string | undefined) => {
    onChange(deviceId);
    setAnchor(undefined);
  };

  return (
    <Box direction="Column" gap="100">
      <Text size="L400">{label}</Text>
      <PopOut
        anchor={anchor}
        position="Bottom"
        align="Start"
        content={
          <FocusTrap
            focusTrapOptions={{
              initialFocus: false,
              onDeactivate: () => setAnchor(undefined),
              clickOutsideDeactivates: true,
              isKeyForward: (evt: KeyboardEvent) => evt.key === 'ArrowDown',
              isKeyBackward: (evt: KeyboardEvent) => evt.key === 'ArrowUp',
              escapeDeactivates: stopPropagation,
            }}
          >
            <Menu className={css.DeviceMenu}>
              <Box direction="Column" style={{ padding: config.space.S100 }}>
                <MenuItem
                  size="300"
                  radii="300"
                  variant="Surface"
                  aria-pressed={!selected}
                  onClick={() => choose(undefined)}
                >
                  <Text size="T300" truncate>
                    {t('System default')}
                  </Text>
                </MenuItem>
                {devices
                  .filter((d) => d.deviceId !== 'default')
                  .map((device) => (
                    <MenuItem
                      key={device.deviceId}
                      size="300"
                      radii="300"
                      variant="Surface"
                      aria-pressed={device.deviceId === value}
                      onClick={() => choose(device.deviceId)}
                    >
                      <Text size="T300" truncate>
                        {device.label}
                      </Text>
                    </MenuItem>
                  ))}
              </Box>
            </Menu>
          </FocusTrap>
        }
      />
      <Button
        className={css.DeviceButton}
        size="300"
        radii="300"
        variant="Secondary"
        fill="Soft"
        outlined
        before={<Icon size="100" src={icon} />}
        after={<Icon size="100" src={Icons.ChevronBottom} />}
        onClick={handleOpen}
        aria-pressed={!!anchor}
      >
        <Box grow="Yes">
          <Text size="T300" truncate>
            {current}
          </Text>
        </Box>
      </Button>
    </Box>
  );
}

function ToggleRow({
  title,
  description,
  value,
  onChange,
}: {
  title: string;
  description: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Box alignItems="Center" gap="300">
      <Box grow="Yes" direction="Column">
        <Text size="T300">{title}</Text>
        <Text size="T200" priority="300">
          {description}
        </Text>
      </Box>
      <Switch variant="Primary" value={value} onChange={onChange} />
    </Box>
  );
}

const STATUS_HINT: Record<Exclude<MicrophoneStatus, 'ready'>, string> = {
  loading: 'Starting microphone…',
  denied: t(
    'Microphone access is blocked. Allow it via the lock icon in the address bar and try again.'
  ),
  'not-found': t('No microphone found. Plug one in or choose another device.'),
  'in-use': t('The microphone is used by another app.'),
  error: t('Unable to access the microphone.'),
};

function MicHint({
  status,
  speaking,
  muted,
}: {
  status: MicrophoneStatus | 'off';
  speaking: boolean;
  muted?: boolean;
}): ReactNode {
  if (muted) {
    return (
      <Text size="T200" className={css.HintWarn}>
        {t('You are muted. Unmute to let others hear you.')}
      </Text>
    );
  }
  if (status === 'off') return null;
  if (status !== 'ready') {
    return (
      <Text size="T200" className={status === 'loading' ? undefined : css.HintError}>
        {STATUS_HINT[status]}
      </Text>
    );
  }
  return speaking ? (
    <Text size="T200" className={css.HintOk}>
      {t('Sounds good, your microphone works.')}
    </Text>
  ) : (
    <Text size="T200" priority="300">
      {t('Say something, the bar should move while you talk.')}
    </Text>
  );
}

/** true once the browser already has microphone permission for us. */
function useMicPermissionGranted(): boolean {
  const [granted, setGranted] = useState(false);
  useEffect(() => {
    let status: PermissionStatus | undefined;
    const update = () => setGranted(status?.state === 'granted');
    navigator.permissions
      ?.query({ name: 'microphone' } as unknown as Parameters<Permissions['query']>[0])
      .then((s) => {
        status = s;
        update();
        s.addEventListener('change', update);
      })
      .catch(() => undefined);
    return () => status?.removeEventListener('change', update);
  }, []);
  return granted;
}

type AudioSettingsCardProps = {
  /** set while connected: the mic mute state of the running call */
  inCall?: { microphone: boolean; openCallSettings: () => void };
  /** mic is enabled in the call preferences (pre-join) */
  microphone?: boolean;
};
export function AudioSettingsCard({ inCall, microphone = true }: AudioSettingsCardProps) {
  const permissionGranted = useMicPermissionGranted();
  const [testing, setTesting] = useState(false);
  const [advanced, setAdvanced] = useState(!!inCall);
  const [status, setStatus] = useState<MicrophoneStatus | 'off'>('off');
  const [speaking, setSpeaking] = useState(false);

  const [audioInput, setAudioInput] = useElementCallSetting(ElementCallSetting.AudioInput);
  const [audioOutput, setAudioOutput] = useElementCallSetting(ElementCallSetting.AudioOutput);
  const [noiseSuppression, setNoiseSuppression] = useElementCallSetting(
    ElementCallSetting.NoiseSuppression
  );
  const [echoCancellation, setEchoCancellation] = useElementCallSetting(
    ElementCallSetting.EchoCancellation
  );
  const [autoGain, setAutoGain] = useElementCallSetting(ElementCallSetting.AutoGainControl);

  const micOn = inCall ? inCall.microphone : microphone;
  const meterActive = micOn && (!!inCall || testing || permissionGranted);

  // re-read device labels once we got permission
  const inputs = useMediaDevices('audioinput', status === 'ready');
  const outputs = useMediaDevices('audiooutput', status === 'ready');

  return (
    <SequenceCard className={css.AudioCard} variant="SurfaceVariant" direction="Column" gap="400">
      <Box direction="Column" gap="200">
        <DeviceSelect
          label={t('Microphone')}
          icon={Icons.Mic}
          devices={inputs}
          value={audioInput}
          onChange={setAudioInput}
        />
        <Box alignItems="Center" gap="300">
          <Box grow="Yes">
            <MicLevelMeter
              deviceId={audioInput}
              active={meterActive}
              onStatus={(s) => setStatus(s)}
              onSpeakingChange={setSpeaking}
            />
          </Box>
          {!inCall && !permissionGranted && micOn && (
            <Button
              size="300"
              radii="300"
              variant="Primary"
              fill={testing ? 'Soft' : 'Solid'}
              onClick={() => setTesting(!testing)}
            >
              <Text size="B300">{testing ? 'Stop' : t('Check mic')}</Text>
            </Button>
          )}
        </Box>
        <MicHint status={status} speaking={speaking} muted={!micOn} />
      </Box>

      {audioOutputSelectionSupported() && outputs.length > 0 && (
        <DeviceSelect
          label={t('Speaker')}
          icon={Icons.VolumeHigh}
          devices={outputs}
          value={audioOutput}
          onChange={setAudioOutput}
        />
      )}

      {!advanced && (
        <Button
          size="300"
          radii="300"
          variant="Secondary"
          fill="None"
          after={<Icon size="50" src={Icons.ChevronBottom} />}
          onClick={() => setAdvanced(true)}
        >
          <Text size="B300">{t('Voice processing')}</Text>
        </Button>
      )}

      {advanced && (
        <Box direction="Column" gap="300">
          <ToggleRow
            title={t('Noise suppression')}
            description={t('Filters out background noise like keyboards and fans.')}
            value={noiseSuppression}
            onChange={setNoiseSuppression}
          />
          <ToggleRow
            title={t('Echo cancellation')}
            description={t('Stops others from hearing themselves through your speakers.')}
            value={echoCancellation}
            onChange={setEchoCancellation}
          />
          <ToggleRow
            title={t('Automatic gain')}
            description={t('Keeps your voice at an even volume.')}
            value={autoGain}
            onChange={setAutoGain}
          />
        </Box>
      )}

      {inCall && (
        <Box direction="Column" gap="200">
          <Text size="T200" priority="300">
            Device and processing changes apply the next time you join. To switch devices right now,
            use the call settings.
          </Text>
          <Button
            size="300"
            radii="300"
            variant="Secondary"
            fill="Soft"
            before={<Icon size="100" src={Icons.Setting} />}
            onClick={inCall.openCallSettings}
          >
            <Text size="B300">{t('Open call settings')}</Text>
          </Button>
        </Box>
      )}
    </SequenceCard>
  );
}
