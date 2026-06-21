import { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { getDb, COLLECTION_FLAGS, isFirebaseConfigured } from '@/services/firebase';
import { DynamicFlag } from '@/types';

const HARDCODED_DEFAULTS: Record<string, any> = {
  isAppEnabled: true,
  p2pEnabled: true,
  panicShakeEnabled: true,
  faceGuardianEnabled: true,
  messageTTLSeconds: 60,
  incognitoWebViewEnabled: true,
  mediaStorageEnabled: true,
  scheduleEnabled: false,
};

export function useFeatureRegistry() {
  const [allFlags, setAllFlags] = useState<DynamicFlag[]>([]);
  const [flags, setFlags] = useState<Record<string, any>>(HARDCODED_DEFAULTS);

  function resolveFlags(docs: DynamicFlag[]): Record<string, any> {
    const resolved: Record<string, any> = { ...HARDCODED_DEFAULTS };
    docs.forEach((flag) => {
      if (flag.enabled) {
        resolved[flag.key] = flag.value !== undefined ? flag.value : flag.defaultValue;
      }
    });
    return resolved;
  }

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setFlags(HARDCODED_DEFAULTS);
      return;
    }

    const db = getDb();
    const q = query(collection(db, COLLECTION_FLAGS), orderBy('category'));

    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const docs = snap.docs.map((d) => ({ id: d.id, ...d.data() } as DynamicFlag));
        setAllFlags(docs);
        setFlags(resolveFlags(docs));
      },
      (_error) => {
        setFlags(HARDCODED_DEFAULTS);
      }
    );

    return unsubscribe;
  }, []);

  function getFlag(key: string, fallback: any = null): any {
    return key in flags ? flags[key] : (HARDCODED_DEFAULTS[key] ?? fallback);
  }

  function isFlagEnabled(key: string): boolean {
    const val = getFlag(key, false);
    return val === true || val === 1;
  }

  return { flags, allFlags, getFlag, isFlagEnabled };
}
