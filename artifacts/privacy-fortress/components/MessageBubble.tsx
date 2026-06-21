import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { ChatMessage } from '@/types';
import { COLORS } from '@/constants';

interface Props {
  message: ChatMessage;
  decrypt?: (text: string) => Promise<string>;
}

function CountdownRing({ expiresAt }: { expiresAt: number }) {
  const size = 20;
  const radius = 8;
  const circumference = 2 * Math.PI * radius;
  const [secondsLeft, setSecondsLeft] = useState(
    Math.max(0, Math.floor((expiresAt - Date.now()) / 1000))
  );
  const totalSeconds = useRef(secondsLeft);

  useEffect(() => {
    const interval = setInterval(() => {
      const left = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) clearInterval(interval);
    }, 500);
    return () => clearInterval(interval);
  }, [expiresAt]);

  const total = totalSeconds.current || 1;
  const fraction = secondsLeft / total;
  const strokeDashoffset = circumference * (1 - fraction);
  const color = fraction > 0.5 ? COLORS.accent : fraction > 0.2 ? '#FFA500' : COLORS.error;

  return (
    <View style={styles.ringContainer}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255,255,255,0.1)"
          strokeWidth={2}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={2}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          rotation={-90}
          originX={size / 2}
          originY={size / 2}
        />
      </Svg>
      <Text style={[styles.countdownText, { color }]}>{secondsLeft}</Text>
    </View>
  );
}

export function MessageBubble({ message, decrypt }: Props) {
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const secondsLeft = Math.max(0, Math.floor((message.expiresAt - Date.now()) / 1000));
  const [displayContent, setDisplayContent] = useState(message.content);

  useEffect(() => {
    if (decrypt && message.content.startsWith('ENC:')) {
      decrypt(message.content)
        .then(setDisplayContent)
        .catch(() => setDisplayContent('[Decryption failed]'));
    } else {
      setDisplayContent(message.content);
    }
  }, [message.content, decrypt]);

  useEffect(() => {
    if (secondsLeft <= 5 && secondsLeft > 0) {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: secondsLeft * 1000,
        useNativeDriver: true,
      }).start();
    }
  }, [secondsLeft]);

  const isEncrypted = message.content.startsWith('ENC:');

  return (
    <Animated.View
      style={[
        styles.row,
        message.isOwn ? styles.ownRow : styles.theirRow,
        { opacity: fadeAnim },
      ]}
    >
      {!message.isOwn && <CountdownRing expiresAt={message.expiresAt} />}
      <View style={[styles.bubble, message.isOwn ? styles.ownBubble : styles.theirBubble]}>
        {isEncrypted && !decrypt && (
          <View style={styles.encryptedTag}>
            <Text style={styles.encryptedTagText}>🔒</Text>
          </View>
        )}
        <Text style={[styles.text, message.isOwn ? styles.ownText : styles.theirText]}>
          {displayContent}
        </Text>
        <Text style={[styles.time, message.isOwn && styles.ownTime]}>
          {new Date(message.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
          {isEncrypted ? ' 🔒' : ''}
        </Text>
      </View>
      {message.isOwn && <CountdownRing expiresAt={message.expiresAt} />}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginVertical: 4,
    paddingHorizontal: 12,
    gap: 6,
  },
  ownRow: { justifyContent: 'flex-end' },
  theirRow: { justifyContent: 'flex-start' },
  bubble: {
    maxWidth: '72%',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  ownBubble: { backgroundColor: COLORS.accent, borderBottomRightRadius: 4 },
  theirBubble: { backgroundColor: COLORS.card, borderBottomLeftRadius: 4 },
  text: { fontSize: 15, lineHeight: 20 },
  ownText: { color: '#000000', fontWeight: '500' },
  theirText: { color: COLORS.text },
  time: { fontSize: 10, color: 'rgba(0,0,0,0.4)', marginTop: 2, alignSelf: 'flex-end' },
  ownTime: { color: 'rgba(0,0,0,0.4)' },
  encryptedTag: { marginBottom: 2 },
  encryptedTagText: { fontSize: 10 },
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 20,
    height: 20,
    marginBottom: 4,
  },
  countdownText: { position: 'absolute', fontSize: 6, fontWeight: '600' },
});
