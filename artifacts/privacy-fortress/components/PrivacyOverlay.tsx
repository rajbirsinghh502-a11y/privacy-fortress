import React from 'react';
import { StyleSheet, View } from 'react-native';
import { COLORS } from '@/constants';
import { ClockDisplay } from './ClockDisplay';

interface Props {
  visible: boolean;
}

export function PrivacyOverlay({ visible }: Props) {
  if (!visible) return null;
  return (
    <View style={styles.overlay}>
      <ClockDisplay />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
