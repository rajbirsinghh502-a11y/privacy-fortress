import { useEffect, useState } from 'react';
import { AppState, AppStateStatus, Platform } from 'react-native';

export function useScreenSecurity() {
  const [isObscured, setIsObscured] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web') return;

    let unmounted = false;

    async function preventCapture() {
      try {
        const SC = await import('expo-screen-capture');
        await SC.preventScreenCaptureAsync();
      } catch {
        // Not critical
      }
    }

    preventCapture();

    const sub = AppState.addEventListener('change', (state: AppStateStatus) => {
      if (unmounted) return;
      if (state === 'inactive' || state === 'background') {
        setIsObscured(true);
      } else if (state === 'active') {
        setIsObscured(false);
      }
    });

    return () => {
      unmounted = true;
      sub.remove();
      if (Platform.OS !== 'web') {
        import('expo-screen-capture').then((SC) => {
          SC.allowScreenCaptureAsync().catch(() => {});
        });
      }
    };
  }, []);

  return { isObscured };
}
