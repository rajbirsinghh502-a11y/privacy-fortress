import { useEffect, useRef, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { getDb, COLLECTION_CONFIG, DOC_SCHEDULE, isFirebaseConfigured } from '@/services/firebase';
import { AdminSchedule, TimeWindow } from '@/types';
import { SCHEDULE_REEVAL_MS } from '@/constants';

type LockoutStatus = 'loading' | 'allowed' | 'locked';

function isInWindow(window: TimeWindow): boolean {
  const now = new Date();
  const day = now.getDay();
  if (!window.days.includes(day)) return false;

  const [startH, startM] = window.start.split(':').map(Number);
  const [endH, endM] = window.end.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  if (endMinutes < startMinutes) {
    return nowMinutes >= startMinutes || nowMinutes < endMinutes;
  }
  return nowMinutes >= startMinutes && nowMinutes < endMinutes;
}

function checkAllowed(schedule: AdminSchedule): boolean {
  if (!schedule.scheduleEnabled) return true;
  return schedule.allowedWindows.some(isInWindow);
}

export function useTimeLockout() {
  const [status, setStatus] = useState<LockoutStatus>('loading');
  const [lockoutMessage, setLockoutMessage] = useState<string>('Access restricted');
  const scheduleRef = useRef<AdminSchedule | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function evaluate() {
    if (!scheduleRef.current) {
      setStatus('allowed');
      return;
    }
    const allowed = checkAllowed(scheduleRef.current);
    setStatus(allowed ? 'allowed' : 'locked');
    if (!allowed && scheduleRef.current.lockoutMessage) {
      setLockoutMessage(scheduleRef.current.lockoutMessage);
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setStatus('allowed');
      return;
    }

    const db = getDb();
    const ref = doc(db, COLLECTION_CONFIG, DOC_SCHEDULE);

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          scheduleRef.current = null;
          setStatus('allowed');
          return;
        }
        scheduleRef.current = snap.data() as AdminSchedule;
        evaluate();
      },
      () => {
        setStatus('allowed');
      }
    );

    intervalRef.current = setInterval(evaluate, SCHEDULE_REEVAL_MS);

    return () => {
      unsubscribe();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return { status, lockoutMessage };
}
