import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ExpoCrypto from 'expo-crypto';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  query,
  orderBy,
} from 'firebase/firestore';
import { getDb, isFirebaseConfigured } from './firebase';

const DEVICE_ID_KEY = '@pf_device_id';
const DEVICE_LABEL_KEY = '@pf_device_label';
const PAIRED_COLLECTION = 'paired_devices';

export interface PairedDevice {
  id: string;
  deviceId: string;
  label: string;
  stealthMode: boolean;
  forceLocked: boolean;
  registeredAt: number;
  lastSeen: number;
}

export async function getOrCreateDeviceId(): Promise<string> {
  let id = await AsyncStorage.getItem(DEVICE_ID_KEY);
  if (!id) {
    const bytes = await ExpoCrypto.getRandomBytesAsync(8);
    id = Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
    await AsyncStorage.setItem(DEVICE_ID_KEY, id);
  }
  return id;
}

export async function getDeviceLabel(): Promise<string> {
  return (await AsyncStorage.getItem(DEVICE_LABEL_KEY)) ?? 'Unknown Device';
}

export async function setDeviceLabel(label: string): Promise<void> {
  await AsyncStorage.setItem(DEVICE_LABEL_KEY, label);
}

export async function registerDevice(deviceId: string, label: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  const ref = doc(db, PAIRED_COLLECTION, deviceId);
  const existing = await getDoc(ref);
  if (!existing.exists()) {
    await setDoc(ref, {
      deviceId,
      label,
      stealthMode: false,
      forceLocked: false,
      registeredAt: Date.now(),
      lastSeen: Date.now(),
    });
  } else {
    await updateDoc(ref, { lastSeen: Date.now(), label });
  }
}

export async function updateLastSeen(deviceId: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  try {
    const db = getDb();
    await updateDoc(doc(db, PAIRED_COLLECTION, deviceId), { lastSeen: Date.now() });
  } catch { /* ignore */ }
}

export function subscribeToDevice(
  deviceId: string,
  onUpdate: (data: Partial<PairedDevice> | null) => void
): () => void {
  if (!isFirebaseConfigured()) {
    onUpdate(null);
    return () => {};
  }
  const db = getDb();
  return onSnapshot(
    doc(db, PAIRED_COLLECTION, deviceId),
    (snap) => {
      if (!snap.exists()) { onUpdate(null); return; }
      onUpdate(snap.data() as PairedDevice);
    },
    () => onUpdate(null)
  );
}

export async function getAllPairedDevices(): Promise<PairedDevice[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  const snap = await getDocs(
    query(collection(db, PAIRED_COLLECTION), orderBy('registeredAt', 'asc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as PairedDevice));
}

export async function setStealthMode(deviceId: string, enabled: boolean): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await updateDoc(doc(db, PAIRED_COLLECTION, deviceId), {
    stealthMode: enabled,
    lastSeen: Date.now(),
  });
}

export async function setForceLocked(deviceId: string, locked: boolean): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await updateDoc(doc(db, PAIRED_COLLECTION, deviceId), {
    forceLocked: locked,
    lastSeen: Date.now(),
  });
}

export async function lockAllDevices(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const devices = await getAllPairedDevices();
  const db = getDb();
  await Promise.all(
    devices.map((d) =>
      updateDoc(doc(db, PAIRED_COLLECTION, d.deviceId), { forceLocked: true })
    )
  );
}

export async function unlockAllDevices(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const devices = await getAllPairedDevices();
  const db = getDb();
  await Promise.all(
    devices.map((d) =>
      updateDoc(doc(db, PAIRED_COLLECTION, d.deviceId), { forceLocked: false })
    )
  );
}

export async function removePairedDevice(deviceId: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await deleteDoc(doc(db, PAIRED_COLLECTION, deviceId));
}
