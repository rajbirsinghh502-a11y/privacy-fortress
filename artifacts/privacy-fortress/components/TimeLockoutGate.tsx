import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTimeLockout } from '@/hooks/useTimeLockout';
import { COLORS } from '@/constants';
import { Feather } from '@expo/vector-icons';

interface Props {
  children: React.ReactNode;
}

export function TimeLockoutGate({ children }: Props) {
  const { status, lockoutMessage } = useTimeLockout();

  if (status === 'loading' || status === 'allowed') {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      <Feather name="lock" size={48} color={COLORS.error} />
      <Text style={styles.title}>Access Restricted</Text>
      <Text style={styles.message}>{lockoutMessage}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  title: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '600',
    textAlign: 'center',
  },
  message: {
    color: COLORS.dimmed,
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
});
