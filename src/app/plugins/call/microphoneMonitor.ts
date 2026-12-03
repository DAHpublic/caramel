/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Shared microphone level monitor.

Opens one capture stream per microphone (shared by every subscriber via
reference counting), measures the RMS level with a Web Audio AnalyserNode and
reports a smoothed 0..1 level about 30 times per second. The stream is stopped
as soon as the last subscriber unsubscribes, so the browser's "recording"
indicator only shows while a meter is actually visible.
*/

export type MicrophoneStatus = 'loading' | 'ready' | 'denied' | 'not-found' | 'in-use' | 'error';

export type MicrophoneLevel = {
  status: MicrophoneStatus;
  /** smoothed level 0..1 (already scaled for display) */
  level: number;
  /** label of the device that is actually captured */
  label?: string;
};

type Listener = (level: MicrophoneLevel) => void;

const errorStatus = (e: unknown): MicrophoneStatus => {
  const name = e instanceof DOMException ? e.name : '';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'denied';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'not-found';
    case 'NotReadableError':
    case 'AbortError':
      return 'in-use';
    default:
      return 'error';
  }
};

class Monitor {
  private listeners = new Set<Listener>();

  private current: MicrophoneLevel = { status: 'loading', level: 0 };

  private stream?: MediaStream;

  private context?: AudioContext;

  private timer?: number;

  private disposed = false;

  constructor(private readonly deviceId: string | undefined) {
    this.start();
  }

  private emit(level: MicrophoneLevel) {
    this.current = level;
    this.listeners.forEach((l) => l(level));
  }

  private async start() {
    if (!navigator.mediaDevices?.getUserMedia) {
      this.emit({ status: 'error', level: 0 });
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: this.deviceId ? { deviceId: { exact: this.deviceId } } : true,
        video: false,
      });
    } catch (e) {
      if (!this.disposed) this.emit({ status: errorStatus(e), level: 0 });
      return;
    }
    if (this.disposed) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    this.stream = stream;

    const AudioCtx: typeof AudioContext | undefined =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) {
      this.emit({ status: 'error', level: 0 });
      return;
    }

    const context = new AudioCtx();
    this.context = context;
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.3;
    source.connect(analyser);

    const label = stream.getAudioTracks()[0]?.label;
    const buffer = new Float32Array(analyser.fftSize);
    let smoothed = 0;

    const tick = () => {
      if (this.disposed) return;
      if (context.state === 'suspended') context.resume().catch(() => undefined);

      analyser.getFloatTimeDomainData(buffer);
      let sum = 0;
      for (let i = 0; i < buffer.length; i += 1) sum += buffer[i] * buffer[i];
      const rms = Math.sqrt(sum / buffer.length);
      // map -60 dB … 0 dB onto 0 … 1, which matches what people perceive as loud
      const db = rms > 0 ? 20 * Math.log10(rms) : -100;
      const level = Math.min(1, Math.max(0, (db + 60) / 60));
      // fast attack, slow release – like a VU meter
      smoothed = level > smoothed ? level : smoothed * 0.85 + level * 0.15;

      this.emit({ status: 'ready', level: smoothed, label });
    };
    this.timer = window.setInterval(tick, 33);
    this.emit({ status: 'ready', level: 0, label });
  }

  subscribe(listener: Listener): void {
    this.listeners.add(listener);
    listener(this.current);
  }

  unsubscribe(listener: Listener): number {
    this.listeners.delete(listener);
    return this.listeners.size;
  }

  dispose() {
    this.disposed = true;
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.context?.close().catch(() => undefined);
  }
}

const monitors = new Map<string, Monitor>();

/**
 * Subscribe to the level of a microphone. `deviceId` undefined = system default.
 * Returns the unsubscribe function.
 */
export function subscribeMicrophoneLevel(
  deviceId: string | undefined,
  listener: Listener
): () => void {
  const key = deviceId ?? 'default';
  let monitor = monitors.get(key);
  if (!monitor) {
    monitor = new Monitor(deviceId);
    monitors.set(key, monitor);
  }
  monitor.subscribe(listener);

  const m = monitor;
  return () => {
    if (m.unsubscribe(listener) === 0) {
      m.dispose();
      if (monitors.get(key) === m) monitors.delete(key);
    }
  };
}
