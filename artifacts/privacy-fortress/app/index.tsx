import { router } from 'expo-router';
import React, { useCallback, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { ClockDisplay } from '@/components/ClockDisplay';
import { CornerTapZones } from '@/components/CornerTapZones';
import { COLORS } from '@/constants';
import { useSession } from '@/context/SessionContext';
import { useAdminConfig } from '@/hooks/useAdminConfig';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { useCornerSequence } from '@/hooks/useCornerSequence';
import { useDeviceIdentity } from '@/hooks/useDeviceIdentity';

export default function ClockScreen() {
  const adminStatus = useAdminConfig();
  const { unlock } = useSession();
  const { authenticate } = useBiometricAuth();
  const { stealthMode, forceLocked } = useDeviceIdentity();

  useEffect(() => {
    if (forceLocked) {
      unlock();
      router.replace('/');
    }
  }, [forceLocked]);

  const handleSequenceComplete = useCallback(async () => {
    if (adminStatus === 'disabled') return;
    if (stealthMode) return;

    const success = await authenticate();
    if (success) {
      unlock();
      router.replace('/chat');
    }
  }, [adminStatus, stealthMode, authenticate, unlock]);

  const { onCornerTap } = useCornerSequence(handleSequenceComplete);

  return (
    <View style={styles.container}>
      <ClockDisplay />
      <CornerTapZones onCornerTap={onCornerTap} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
