import { router } from 'expo-router';
import React, { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { ClockDisplay } from '@/components/ClockDisplay';
import { CornerTapZones } from '@/components/CornerTapZones';
import { COLORS } from '@/constants';
import { useSession } from '@/context/SessionContext';
import { useAdminConfig } from '@/hooks/useAdminConfig';
import { useBiometricAuth } from '@/hooks/useBiometricAuth';
import { useCornerSequence } from '@/hooks/useCornerSequence';

export default function ClockScreen() {
  const adminStatus = useAdminConfig();
  const { unlock } = useSession();
  const { authenticate } = useBiometricAuth();

  const handleSequenceComplete = useCallback(async () => {
    if (adminStatus === 'disabled') return;

    const success = await authenticate();
    if (success) {
      unlock();
      router.replace('/chat');
    }
  }, [adminStatus, authenticate, unlock]);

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
