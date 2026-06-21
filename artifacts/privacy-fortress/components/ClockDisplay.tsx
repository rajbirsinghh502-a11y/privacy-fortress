import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useClock } from '@/hooks/useClock';
import { COLORS } from '@/constants';

export function ClockDisplay() {
  const { hours, minutes, seconds, ampm, dateString } = useClock();

  return (
    <View style={styles.container}>
      <Text style={styles.date}>{dateString}</Text>
      <View style={styles.separator} />
      <View style={styles.timeRow}>
        <Text style={styles.time}>
          {hours}:{minutes}
        </Text>
        <View style={styles.sidePart}>
          <Text style={styles.seconds}>{seconds}</Text>
          <Text style={styles.ampm}>{ampm}</Text>
        </View>
      </View>
      <View style={styles.line} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  date: {
    color: COLORS.dimmed,
    fontSize: 12,
    letterSpacing: 4,
    fontWeight: '300',
    marginBottom: 16,
    textTransform: 'uppercase',
  },
  separator: {
    height: 1,
    width: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  time: {
    color: COLORS.text,
    fontSize: 64,
    fontWeight: '100',
    letterSpacing: -2,
    lineHeight: 72,
  },
  sidePart: {
    marginLeft: 8,
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  seconds: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 20,
    fontWeight: '200',
    lineHeight: 24,
  },
  ampm: {
    color: 'rgba(255,255,255,0.45)',
    fontSize: 14,
    fontWeight: '300',
    lineHeight: 18,
    letterSpacing: 2,
  },
  line: {
    marginTop: 20,
    height: 1,
    width: 180,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
});
