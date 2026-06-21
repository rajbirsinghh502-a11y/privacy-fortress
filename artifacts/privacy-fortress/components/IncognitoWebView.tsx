import React, { useRef, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { COLORS } from '@/constants';

const BLOCKED_DOMAINS = [
  'doubleclick.net',
  'googlesyndication.com',
  'facebook.com/tr',
  'analytics.google.com',
];

interface Props {
  initialUrl?: string;
  onClose: () => void;
}

export function IncognitoWebView({ initialUrl = 'https://duckduckgo.com', onClose }: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [inputUrl, setInputUrl] = useState(initialUrl);
  const webViewRef = useRef<any>(null);

  if (Platform.OS === 'web') {
    return (
      <View style={styles.container}>
        <View style={styles.banner}>
          <Feather name="shield" size={12} color={COLORS.accent} />
          <Text style={styles.bannerText}>Incognito — No cookies — No history</Text>
        </View>
        <View style={styles.chrome}>
          <Pressable onPress={onClose} style={styles.iconBtn}>
            <Feather name="x" size={18} color={COLORS.text} />
          </Pressable>
          <TextInput
            style={styles.addressBar}
            value={inputUrl}
            onChangeText={setInputUrl}
            onSubmitEditing={() => setUrl(inputUrl)}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            returnKeyType="go"
            placeholderTextColor={COLORS.dimmed}
            selectionColor={COLORS.accent}
          />
        </View>
        <View style={styles.placeholder}>
          <Feather name="globe" size={48} color={COLORS.dimmed} />
          <Text style={styles.placeholderText}>Incognito browser not available on web</Text>
        </View>
      </View>
    );
  }

  const WebView = require('react-native-webview').WebView;

  return (
    <View style={styles.container}>
      <View style={styles.banner}>
        <Feather name="shield" size={12} color={COLORS.accent} />
        <Text style={styles.bannerText}>Incognito — No cookies — No history</Text>
      </View>
      <View style={styles.chrome}>
        <Pressable onPress={() => webViewRef.current?.goBack()} style={styles.iconBtn}>
          <Feather name="arrow-left" size={18} color={COLORS.text} />
        </Pressable>
        <Pressable onPress={() => webViewRef.current?.goForward()} style={styles.iconBtn}>
          <Feather name="arrow-right" size={18} color={COLORS.text} />
        </Pressable>
        <TextInput
          style={styles.addressBar}
          value={inputUrl}
          onChangeText={setInputUrl}
          onSubmitEditing={() => setUrl(inputUrl.startsWith('http') ? inputUrl : `https://${inputUrl}`)}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          returnKeyType="go"
          placeholderTextColor={COLORS.dimmed}
          selectionColor={COLORS.accent}
        />
        <Pressable onPress={onClose} style={styles.iconBtn}>
          <Feather name="x" size={18} color={COLORS.text} />
        </Pressable>
      </View>
      <WebView
        ref={webViewRef}
        source={{ uri: url }}
        incognito={true}
        thirdPartyCookiesEnabled={false}
        sharedCookiesEnabled={false}
        cacheEnabled={false}
        cacheMode="LOAD_NO_CACHE"
        style={styles.webView}
        onNavigationStateChange={(state: any) => {
          setInputUrl(state.url);
        }}
        onShouldStartLoadWithRequest={(request: any) => {
          const blocked = BLOCKED_DOMAINS.some((d) => request.url.includes(d));
          return !blocked;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,255,133,0.08)',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  bannerText: {
    color: COLORS.accent,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  chrome: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    paddingHorizontal: 8,
    paddingVertical: 8,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconBtn: {
    padding: 6,
  },
  addressBar: {
    flex: 1,
    backgroundColor: COLORS.background,
    color: COLORS.text,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    fontSize: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  webView: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  placeholderText: {
    color: COLORS.dimmed,
    fontSize: 14,
  },
});
