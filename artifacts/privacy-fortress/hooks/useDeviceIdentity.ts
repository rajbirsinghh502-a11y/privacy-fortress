import { useEffect, useRef, useState } from 'react';
import {
  getOrCreateDeviceId,
  getDeviceLabel,
  registerDevice,
  subscribeToDevice,
  updateLastSeen,
} from '@/services/deviceIdentity';

export interface DeviceState {
  deviceId: string | null;
  stealthMode: boolean;
  forceLocked: boolean;
  isRegistered: boolean;
}

export function useDeviceIdentity(): DeviceState {
  const [state, setState] = useState<DeviceState>({
    deviceId: null,
    stealthMode: false,
    forceLocked: false,
    isRegistered: false,
  });
  const unsubRef = useRef<(() => void) | null>(null);
  const heartbeatRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    let mounted = true;

    async function init() {
      const deviceId = await getOrCreateDeviceId();
      const label = await getDeviceLabel();

      if (!mounted) return;

      setState((prev) => ({ ...prev, deviceId }));

      await registerDevice(deviceId, label);

      if (!mounted) return;
      setState((prev) => ({ ...prev, isRegistered: true }));

      unsubRef.current = subscribeToDevice(deviceId, (data) => {
        if (!mounted) return;
        setState((prev) => ({
          ...prev,
          stealthMode: data?.stealthMode ?? false,
          forceLocked: data?.forceLocked ?? false,
        }));
      });

      heartbeatRef.current = setInterval(() => {
        updateLastSeen(deviceId).catch(() => {});
      }, 60_000);
    }

    init().catch(() => {});

    return () => {
      mounted = false;
      unsubRef.current?.();
      if (heartbeatRef.current) clearInterval(heartbeatRef.current);
    };
  }, []);

  return state;
}
