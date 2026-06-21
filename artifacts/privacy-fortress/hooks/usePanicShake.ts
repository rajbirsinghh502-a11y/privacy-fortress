import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';
import {
  SHAKE_THRESHOLD,
  SHAKE_REQUIRED,
  SHAKE_WINDOW_MS,
  SHAKE_COOLDOWN_MS,
} from '@/constants';

export function usePanicShake(onPanic: () => void, enabled = true) {
  const shakeTimestamps = useRef<number[]>([]);
  const cooldownRef = useRef(false);
  const subscriptionRef = useRef<any>(null);

  useEffect(() => {
    if (!enabled || Platform.OS === 'web') return;

    let mounted = true;

    async function setup() {
      try {
        const { Accelerometer } = await import('expo-sensors');
        Accelerometer.setUpdateInterval(50);
        subscriptionRef.current = Accelerometer.addListener(({ x, y, z }) => {
          if (!mounted || cooldownRef.current) return;

          const magnitude = Math.sqrt(x * x + y * y + z * z) - 1;
          if (magnitude >= SHAKE_THRESHOLD) {
            const now = Date.now();
            shakeTimestamps.current = shakeTimestamps.current.filter(
              (t) => now - t <= SHAKE_WINDOW_MS
            );
            shakeTimestamps.current.push(now);

            if (shakeTimestamps.current.length >= SHAKE_REQUIRED) {
              shakeTimestamps.current = [];
              cooldownRef.current = true;
              onPanic();
              setTimeout(() => {
                cooldownRef.current = false;
              }, SHAKE_COOLDOWN_MS);
            }
          }
        });
      } catch {
        // expo-sensors not available
      }
    }

    setup();

    return () => {
      mounted = false;
      subscriptionRef.current?.remove();
    };
  }, [enabled, onPanic]);
}
