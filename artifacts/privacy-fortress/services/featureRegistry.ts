import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  getDocs,
  doc,
  query,
  where,
  orderBy,
  writeBatch,
  serverTimestamp,
} from 'firebase/firestore';
import { getDb, COLLECTION_FLAGS, isFirebaseConfigured } from './firebase';
import { DynamicFlag } from '@/types';

const camelCaseRegex = /^[a-zA-Z][a-zA-Z0-9_]*$/;

export async function addFeatureFlag(
  input: Omit<DynamicFlag, 'id' | 'createdAt' | 'updatedAt'>
): Promise<void> {
  if (!isFirebaseConfigured()) throw new Error('Firebase not configured');
  if (!camelCaseRegex.test(input.key)) {
    throw new Error('Flag key must be camelCase (letters, numbers, underscores only)');
  }
  const db = getDb();
  const existing = await getDocs(
    query(collection(db, COLLECTION_FLAGS), where('key', '==', input.key))
  );
  if (!existing.empty) {
    throw new Error(`A flag with key "${input.key}" already exists`);
  }
  const now = Date.now();
  await addDoc(collection(db, COLLECTION_FLAGS), {
    ...input,
    createdAt: now,
    updatedAt: now,
  });
}

export async function updateFlagValue(id: string, value: any): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await updateDoc(doc(db, COLLECTION_FLAGS, id), { value, updatedAt: Date.now() });
}

export async function toggleFlag(id: string, enabled: boolean): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await updateDoc(doc(db, COLLECTION_FLAGS, id), { enabled, updatedAt: Date.now() });
}

export async function updateFlag(id: string, changes: Partial<DynamicFlag>): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await updateDoc(doc(db, COLLECTION_FLAGS, id), { ...changes, updatedAt: Date.now() });
}

export async function deleteFeatureFlag(id: string): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  await deleteDoc(doc(db, COLLECTION_FLAGS, id));
}

export async function getAllFlags(): Promise<DynamicFlag[]> {
  if (!isFirebaseConfigured()) return [];
  const db = getDb();
  const snap = await getDocs(
    query(collection(db, COLLECTION_FLAGS), orderBy('createdAt', 'desc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as DynamicFlag));
}

export async function seedDefaultFlags(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  const db = getDb();
  const existing = await getDocs(collection(db, COLLECTION_FLAGS));
  if (!existing.empty) return;

  const batch = writeBatch(db);
  const now = Date.now();
  const defaults: Omit<DynamicFlag, 'id'>[] = [
    {
      key: 'isAppEnabled',
      label: 'App Enabled',
      description: 'Master kill switch. Set to false to disable all connected devices.',
      type: 'boolean',
      defaultValue: true,
      value: true,
      enabled: true,
      category: 'Security',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'p2pEnabled',
      label: 'P2P Messaging',
      description: 'Enable peer-to-peer encrypted messaging.',
      type: 'boolean',
      defaultValue: true,
      value: true,
      enabled: true,
      category: 'Chat',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'panicShakeEnabled',
      label: 'Panic Shake',
      description: 'Trigger panic wipe on shake gesture.',
      type: 'boolean',
      defaultValue: true,
      value: true,
      enabled: true,
      category: 'Security',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'faceGuardianEnabled',
      label: 'Face Guardian',
      description: 'Lock app when multiple faces detected.',
      type: 'boolean',
      defaultValue: true,
      value: true,
      enabled: true,
      category: 'Security',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'messageTTLSeconds',
      label: 'Message TTL (seconds)',
      description: 'How long messages survive before self-destructing.',
      type: 'number',
      defaultValue: 60,
      value: 60,
      enabled: true,
      category: 'Chat',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'incognitoWebViewEnabled',
      label: 'Incognito Browser',
      description: 'Show incognito in-app browser option.',
      type: 'boolean',
      defaultValue: true,
      value: true,
      enabled: true,
      category: 'UI',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'mediaStorageEnabled',
      label: 'Hidden Media Storage',
      description: 'Enable saving media to hidden .pfmedia directory.',
      type: 'boolean',
      defaultValue: true,
      value: true,
      enabled: true,
      category: 'Media',
      createdAt: now,
      updatedAt: now,
    },
    {
      key: 'scheduleEnabled',
      label: 'Time Schedule Lock',
      description: 'Restrict app access to specific time windows.',
      type: 'boolean',
      defaultValue: false,
      value: false,
      enabled: true,
      category: 'Admin',
      createdAt: now,
      updatedAt: now,
    },
  ];

  defaults.forEach((flag) => {
    const ref = doc(collection(db, COLLECTION_FLAGS));
    batch.set(ref, flag);
  });
  await batch.commit();
}
