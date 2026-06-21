import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { CORNER_ZONE_SIZE } from '@/constants';

type Corner = 'TL' | 'TR' | 'BL' | 'BR';

interface Props {
  onCornerTap: (corner: Corner) => void;
}

export function CornerTapZones({ onCornerTap }: Props) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      <Pressable
        style={[styles.zone, styles.topLeft]}
        onPress={() => onCornerTap('TL')}
        android_ripple={null}
      />
      <Pressable
        style={[styles.zone, styles.topRight]}
        onPress={() => onCornerTap('TR')}
        android_ripple={null}
      />
      <Pressable
        style={[styles.zone, styles.bottomLeft]}
        onPress={() => onCornerTap('BL')}
        android_ripple={null}
      />
      <Pressable
        style={[styles.zone, styles.bottomRight]}
        onPress={() => onCornerTap('BR')}
        android_ripple={null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  zone: {
    position: 'absolute',
    width: CORNER_ZONE_SIZE,
    height: CORNER_ZONE_SIZE,
    backgroundColor: 'transparent',
  },
  topLeft: {
    top: 0,
    left: 0,
  },
  topRight: {
    top: 0,
    right: 0,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
  },
});
