import { useState } from 'react';
import { Alert, Platform } from 'react-native';

type BiometricStatus = 'idle' | 'authenticating' | 'success' | 'failed' | 'unavailable';

interface BiometricAuthResult {
  status: BiometricStatus;
  authenticate: () => Promise<boolean>;
}

export function useBiometricAuth(): BiometricAuthResult {
  const [status, setStatus] = useState<BiometricStatus>('idle');

  async function authenticate(): Promise<boolean> {
    if (Platform.OS === 'web') {
      setStatus('success');
      return true;
    }

    try {
      const LocalAuth = await import('expo-local-authentication');
      const hasHardware = await LocalAuth.hasHardwareAsync();
      const isEnrolled = await LocalAuth.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        setStatus('unavailable');
        return false;
      }

      setStatus('authenticating');
      const result = await LocalAuth.authenticateAsync({
        promptMessage: '',
        fallbackLabel: '',
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
        requireConfirmation: false,
      });

      if (result.success) {
        setStatus('success');
        return true;
      } else {
        setStatus('failed');
        if (__DEV__) {
          Alert.alert('Biometric Failed', result.error ?? 'Unknown error');
        }
        return false;
      }
    } catch (e) {
      setStatus('failed');
      if (__DEV__) {
        Alert.alert('Biometric Error', String(e));
      }
      return false;
    }
  }

  return { status, authenticate };
}
