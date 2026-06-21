import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { MessageBubble } from '@/components/MessageBubble';
import { PrivacyOverlay } from '@/components/PrivacyOverlay';
import { TimeLockoutGate } from '@/components/TimeLockoutGate';
import { IncognitoWebView } from '@/components/IncognitoWebView';
import { COLORS, MESSAGE_TTL_MS } from '@/constants';
import { useEncryption } from '@/context/EncryptionContext';
import { useSession } from '@/context/SessionContext';
import { useDeviceIdentity } from '@/hooks/useDeviceIdentity';
import { useFaceGuardian } from '@/hooks/useFaceGuardian';
import { useFeatureRegistry } from '@/hooks/useFeatureRegistry';
import { useP2PChat } from '@/hooks/useP2PChat';
import { usePanicShake } from '@/hooks/usePanicShake';
import { useScreenSecurity } from '@/hooks/useScreenSecurity';
import { wipeAllMessages } from '@/services/database';
import { wipeMediaStore } from '@/services/mediaStore';
import * as PeerSvc from '@/services/peerService';
import { setForceLocked } from '@/services/deviceIdentity';

export default function ChatScreen() {
  const insets = useSafeAreaInsets();
  const { lock } = useSession();
  const { flags } = useFeatureRegistry();
  const { isObscured } = useScreenSecurity();
  const { isEncrypted, passphrase, setPassphrase, encrypt, decrypt, newPassphrase } = useEncryption();
  const { deviceId, forceLocked } = useDeviceIdentity();

  const [inputText, setInputText] = useState('');
  const [connectId, setConnectId] = useState('');
  const [showConnect, setShowConnect] = useState(false);
  const [showBrowser, setShowBrowser] = useState(false);
  const [showMyId, setShowMyId] = useState(false);
  const [showEncryption, setShowEncryption] = useState(false);
  const [passphraseInput, setPassphraseInput] = useState('');
  const listRef = useRef<FlatList>(null);

  const messageTTLMs = (flags.messageTTLSeconds ?? 60) * 1000;

  const { myPeerId, connectionState, messages, connect, sendText, clearAll } =
    useP2PChat(flags.p2pEnabled ?? true, messageTTLMs);

  const triggerPanic = useCallback(async () => {
    PeerSvc.destroyPeer();
    await Promise.allSettled([wipeAllMessages(), wipeMediaStore()]);
    if (deviceId) await setForceLocked(deviceId, false).catch(() => {});
    lock();
    router.replace('/');
  }, [lock, deviceId]);

  useEffect(() => {
    if (forceLocked) {
      triggerPanic();
    }
  }, [forceLocked]);

  usePanicShake(triggerPanic, flags.panicShakeEnabled ?? true);
  useFaceGuardian(triggerPanic, flags.faceGuardianEnabled ?? true);

  useEffect(() => {
    if (messages.length > 0) {
      listRef.current?.scrollToEnd({ animated: true });
    }
  }, [messages.length]);

  const handleSend = async () => {
    if (!inputText.trim()) return;
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const content = isEncrypted ? await encrypt(inputText.trim()) : inputText.trim();
    await sendText(content);
    setInputText('');
  };

  const handleLock = () => {
    Alert.alert('Lock App', 'Return to clock screen?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Lock',
        onPress: () => {
          lock();
          router.replace('/');
        },
      },
    ]);
  };

  const handlePanic = () => {
    Alert.alert('PANIC WIPE', 'Destroy all messages and lock immediately?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'WIPE', style: 'destructive', onPress: triggerPanic },
    ]);
  };

  const handleConnect = () => {
    if (!connectId.trim()) return;
    connect(connectId.trim());
    setShowConnect(false);
    setConnectId('');
  };

  const handleSetPassphrase = () => {
    setPassphrase(passphraseInput.trim());
    setShowEncryption(false);
  };

  const handleGenerateKey = async () => {
    const p = await newPassphrase();
    setPassphraseInput(p);
  };

  const connectionColor =
    connectionState === 'connected'
      ? COLORS.accent
      : connectionState === 'error'
      ? COLORS.error
      : COLORS.dimmed;

  return (
    <TimeLockoutGate>
      <KeyboardAvoidingView style={styles.container} behavior="padding">
        <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
          <View style={styles.headerLeft}>
            <View style={[styles.dot, { backgroundColor: connectionColor }]} />
            <Text style={styles.headerTitle} numberOfLines={1}>
              {connectionState === 'connected'
                ? 'Connected'
                : connectionState === 'ready'
                ? 'Ready'
                : connectionState}
            </Text>
          </View>
          <View style={styles.headerRight}>
            <Pressable
              onPress={() => setShowEncryption(true)}
              style={[styles.iconBtn, isEncrypted && styles.encryptedBtn]}
            >
              <Feather name={isEncrypted ? 'lock' : 'unlock'} size={18} color={isEncrypted ? COLORS.accent : COLORS.dimmed} />
            </Pressable>
            {flags.incognitoWebViewEnabled && (
              <Pressable onPress={() => setShowBrowser(true)} style={styles.iconBtn}>
                <Feather name="globe" size={20} color={COLORS.dimmed} />
              </Pressable>
            )}
            <Pressable onPress={() => router.push('/admin/index')} style={styles.iconBtn}>
              <Feather name="settings" size={20} color={COLORS.dimmed} />
            </Pressable>
            <Pressable onPress={handlePanic} style={[styles.iconBtn, styles.panicBtn]}>
              <Feather name="trash-2" size={18} color={COLORS.error} />
            </Pressable>
            <Pressable onPress={handleLock} style={styles.iconBtn}>
              <Feather name="log-out" size={20} color={COLORS.dimmed} />
            </Pressable>
          </View>
        </View>

        {isEncrypted && (
          <View style={styles.encryptedBanner}>
            <Feather name="shield" size={11} color={COLORS.accent} />
            <Text style={styles.encryptedBannerText}>End-to-end encrypted</Text>
          </View>
        )}

        {messages.length === 0 ? (
          <View style={styles.empty}>
            <Feather name="message-circle" size={40} color={COLORS.border} />
            <Text style={styles.emptyTitle}>No messages</Text>
            <Text style={styles.emptyText}>
              Messages self-destruct after {Math.round(messageTTLMs / 1000)}s
            </Text>
            <Pressable onPress={() => setShowMyId(true)} style={styles.myIdBtn}>
              <Feather name="copy" size={14} color={COLORS.accent} />
              <Text style={styles.myIdBtnText}>Show My ID</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={messages}
            keyExtractor={(m) => m.id}
            renderItem={({ item }) => (
              <MessageBubble
                message={item}
                decrypt={isEncrypted ? decrypt : undefined}
              />
            )}
            contentContainerStyle={styles.messageList}
            showsVerticalScrollIndicator={false}
          />
        )}

        <View style={[styles.inputRow, { paddingBottom: insets.bottom + 8 }]}>
          <Pressable onPress={() => setShowConnect(true)} style={styles.iconBtn}>
            <Feather name="user-plus" size={22} color={COLORS.dimmed} />
          </Pressable>
          <TextInput
            style={styles.input}
            value={inputText}
            onChangeText={setInputText}
            placeholder={isEncrypted ? '🔒 Encrypted message...' : 'Type a message...'}
            placeholderTextColor={COLORS.dimmed}
            selectionColor={COLORS.accent}
            multiline
            maxLength={2000}
            returnKeyType="send"
            onSubmitEditing={handleSend}
            blurOnSubmit
          />
          <Pressable
            onPress={handleSend}
            style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
            disabled={!inputText.trim()}
          >
            <Feather name="send" size={18} color={inputText.trim() ? '#000000' : COLORS.dimmed} />
          </Pressable>
        </View>

        <PrivacyOverlay visible={isObscured} />

        {/* My ID modal */}
        <Modal visible={showMyId} transparent animationType="fade" onRequestClose={() => setShowMyId(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowMyId(false)}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Your Peer ID</Text>
              <Text style={styles.peerIdText}>{myPeerId ?? 'Initializing...'}</Text>
              <Text style={styles.modalHint}>Share this with your chat partner</Text>
              {deviceId && (
                <>
                  <View style={styles.divider} />
                  <Text style={styles.modalSubtitle}>Device ID</Text>
                  <Text style={styles.peerIdText}>{deviceId}</Text>
                  <Text style={styles.modalHint}>Used for admin remote control</Text>
                </>
              )}
            </View>
          </Pressable>
        </Modal>

        {/* Connect modal */}
        <Modal visible={showConnect} transparent animationType="slide" onRequestClose={() => setShowConnect(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowConnect(false)}>
            <View style={styles.modalCard}>
              <Text style={styles.modalTitle}>Connect to Peer</Text>
              <TextInput
                style={styles.connectInput}
                value={connectId}
                onChangeText={setConnectId}
                placeholder="Enter peer ID..."
                placeholderTextColor={COLORS.dimmed}
                selectionColor={COLORS.accent}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable onPress={handleConnect} style={styles.connectBtn}>
                <Text style={styles.connectBtnText}>Connect</Text>
              </Pressable>
            </View>
          </Pressable>
        </Modal>

        {/* Encryption modal */}
        <Modal visible={showEncryption} transparent animationType="slide" onRequestClose={() => setShowEncryption(false)}>
          <Pressable style={styles.modalBackdrop} onPress={() => setShowEncryption(false)}>
            <View style={styles.modalCard}>
              <View style={styles.encryptionHeader}>
                <Feather name="shield" size={24} color={COLORS.accent} />
                <Text style={styles.modalTitle}>E2E Encryption</Text>
              </View>
              <Text style={styles.modalHint}>
                Both devices must use the same passphrase. Generate one here and share it securely.
              </Text>
              <TextInput
                style={styles.connectInput}
                value={passphraseInput}
                onChangeText={setPassphraseInput}
                placeholder="Enter or generate passphrase..."
                placeholderTextColor={COLORS.dimmed}
                selectionColor={COLORS.accent}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Pressable onPress={handleGenerateKey} style={styles.generateBtn}>
                <Feather name="refresh-cw" size={14} color={COLORS.accent} />
                <Text style={styles.generateBtnText}>Generate Random Key</Text>
              </Pressable>
              <Pressable onPress={handleSetPassphrase} style={styles.connectBtn}>
                <Text style={styles.connectBtnText}>Enable Encryption</Text>
              </Pressable>
              {isEncrypted && (
                <Pressable onPress={() => { setPassphrase(''); setShowEncryption(false); }} style={styles.cancelBtn}>
                  <Text style={styles.cancelBtnText}>Disable Encryption</Text>
                </Pressable>
              )}
            </View>
          </Pressable>
        </Modal>

        {/* Incognito browser */}
        <Modal visible={showBrowser} animationType="slide" onRequestClose={() => setShowBrowser(false)}>
          <IncognitoWebView onClose={() => setShowBrowser(false)} />
        </Modal>
      </KeyboardAvoidingView>
    </TimeLockoutGate>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  headerTitle: { color: COLORS.text, fontSize: 15, fontWeight: '600', textTransform: 'capitalize' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  iconBtn: { padding: 8 },
  encryptedBtn: { backgroundColor: 'rgba(0,255,133,0.08)', borderRadius: 8 },
  panicBtn: { backgroundColor: 'rgba(255,68,68,0.1)', borderRadius: 8 },
  encryptedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,255,133,0.06)',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,255,133,0.1)',
  },
  encryptedBannerText: { color: COLORS.accent, fontSize: 11, fontWeight: '500', letterSpacing: 0.5 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyTitle: { color: COLORS.text, fontSize: 18, fontWeight: '600', marginTop: 8 },
  emptyText: { color: COLORS.dimmed, fontSize: 13 },
  myIdBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    backgroundColor: 'rgba(0,255,133,0.08)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0,255,133,0.2)',
  },
  myIdBtnText: { color: COLORS.accent, fontSize: 13, fontWeight: '500' },
  messageList: { paddingVertical: 12 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 8,
  },
  input: {
    flex: 1,
    backgroundColor: COLORS.card,
    color: COLORS.text,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 15,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sendBtn: {
    backgroundColor: COLORS.accent,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  sendBtnDisabled: { backgroundColor: COLORS.card },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 24,
    width: '100%',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  modalTitle: { color: COLORS.text, fontSize: 18, fontWeight: '700', textAlign: 'center' },
  modalSubtitle: { color: COLORS.dimmed, fontSize: 12, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  peerIdText: {
    color: COLORS.accent,
    fontSize: 12,
    fontFamily: 'monospace',
    textAlign: 'center',
    backgroundColor: COLORS.background,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalHint: { color: COLORS.dimmed, fontSize: 12, textAlign: 'center' },
  divider: { height: 1, backgroundColor: COLORS.border },
  connectInput: {
    backgroundColor: COLORS.background,
    color: COLORS.text,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  connectBtn: {
    backgroundColor: COLORS.accent,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  connectBtnText: { color: '#000000', fontWeight: '700', fontSize: 15 },
  cancelBtn: { borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  cancelBtnText: { color: COLORS.error, fontSize: 14, fontWeight: '500' },
  encryptionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: 'rgba(0,255,133,0.06)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,255,133,0.15)',
  },
  generateBtnText: { color: COLORS.accent, fontSize: 13, fontWeight: '500' },
});
