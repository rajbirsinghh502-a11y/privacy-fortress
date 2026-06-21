import React, { createContext, useContext, useMemo, useState } from 'react';

interface SessionContextValue {
  isUnlocked: boolean;
  unlock: () => void;
  lock: () => void;
}

const SessionContext = createContext<SessionContextValue>({
  isUnlocked: false,
  unlock: () => {},
  lock: () => {},
});

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [isUnlocked, setIsUnlocked] = useState(false);

  const value = useMemo<SessionContextValue>(
    () => ({
      isUnlocked,
      unlock: () => setIsUnlocked(true),
      lock: () => setIsUnlocked(false),
    }),
    [isUnlocked]
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}
