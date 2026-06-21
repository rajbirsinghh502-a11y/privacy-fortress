import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';

const getHiddenDir = () => `${FileSystem.documentDirectory}.pfmedia/`;

async function ensureHiddenDir(): Promise<void> {
  const dir = getHiddenDir();
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    if (Platform.OS === 'android') {
      await FileSystem.writeAsStringAsync(`${dir}.nomedia`, '');
    }
  }
}

export async function saveToHiddenStore(sourceUri: string): Promise<string> {
  await ensureHiddenDir();
  const id = `${Date.now().toString()}_${Math.random().toString(36).substr(2, 9)}`;
  const ext = sourceUri.split('.').pop() ?? 'bin';
  const dest = `${getHiddenDir()}${id}.${ext}`;
  await FileSystem.copyAsync({ from: sourceUri, to: dest });
  return dest;
}

export async function wipeMediaStore(): Promise<void> {
  const dir = getHiddenDir();
  const info = await FileSystem.getInfoAsync(dir);
  if (info.exists) {
    await FileSystem.deleteAsync(dir, { idempotent: true });
  }
}
