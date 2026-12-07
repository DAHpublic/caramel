/*
Caramel – Discord-style Matrix client
SPDX-License-Identifier: AGPL-3.0-only

Storage writes and observable values notify their listeners in a plain loop.
If one listener throws (e.g. a view that was just closed), the loop stops:
the remaining listeners never hear about the change and the error bubbles up
into the sync writer. Parts of the UI then stay stale (new channels only
showed after a reload). Here every listener is called on its own, and a
failing one is only logged.
*/

import { ObservableValue } from 'neurone/lib/utils/observable';
import { WriteObserverBridge } from 'neurone/lib/storage/collection/WriteObserverBridge';

type Listener = (value: unknown) => void;
type Observer = { onPut: (entries: unknown[]) => void; onDelete: (keys: unknown[]) => void };

let hardened = false;

const report = (where: string, err: unknown) => {
  // eslint-disable-next-line no-console
  console.error(`[caramel] ${where} listener failed`, err);
};

const callSafely = (where: string, fn: () => unknown) => {
  try {
    const result = fn();
    if (result instanceof Promise) result.catch((err) => report(where, err));
  } catch (err) {
    report(where, err);
  }
};

export const hardenObservers = () => {
  if (hardened) return;
  hardened = true;

  const valueProto = ObservableValue.prototype as unknown as {
    publish: (publisherKey: string, value: unknown) => void;
  };
  const originalPublish = valueProto.publish;
  valueProto.publish = function publish(this: unknown, publisherKey: string, value: unknown) {
    const self = this as { listeners: Set<Listener>; read: unknown };
    const { listeners } = self;
    // publisher/dispose checks of the original, without notifying anyone
    self.listeners = new Set();
    try {
      originalPublish.call(this, publisherKey, value);
    } finally {
      self.listeners = listeners;
    }
    Array.from(listeners).forEach((listener) => {
      if (!listeners.has(listener)) return; // unsubscribed meanwhile
      callSafely('observable', () => listener(self.read));
    });
  };

  const bridgeProto = WriteObserverBridge.prototype as unknown as {
    observers: Set<Observer>;
    onPut: (entries: unknown[]) => void;
    onDelete: (keys: unknown[]) => void;
  };
  bridgeProto.onPut = function onPut(this: { observers: Set<Observer> }, entries: unknown[]) {
    Array.from(this.observers).forEach((observer) => {
      callSafely('storage put', () => observer.onPut(entries));
    });
  };
  bridgeProto.onDelete = function onDelete(this: { observers: Set<Observer> }, keys: unknown[]) {
    Array.from(this.observers).forEach((observer) => {
      callSafely('storage delete', () => observer.onDelete(keys));
    });
  };
};
