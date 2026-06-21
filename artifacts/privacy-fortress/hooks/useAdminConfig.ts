import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { getDb, COLLECTION_CONFIG, DOC_GLOBAL, isFirebaseConfigured } from '@/services/firebase';

type AdminConfigStatus = 'loading' | 'enabled' | 'disabled' | 'error';

export function useAdminConfig(): AdminConfigStatus {
  const [status, setStatus] = useState<AdminConfigStatus>('loading');

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setStatus('enabled');
      return;
    }

    const db = getDb();
    const ref = doc(db, COLLECTION_CONFIG, DOC_GLOBAL);

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          setStatus('enabled');
          return;
        }
        const data = snap.data();
        if (data?.isAppEnabled === false) {
          setStatus('disabled');
        } else {
          setStatus('enabled');
        }
      },
      (error) => {
        if (__DEV__) console.warn('Admin config error (failing open):', error);
        setStatus('enabled');
      }
    );

    return unsubscribe;
  }, []);

  return status;
}
