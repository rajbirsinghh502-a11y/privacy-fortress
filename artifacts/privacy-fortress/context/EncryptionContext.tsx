import React, { createContext, useContext, useMemo, useState } from 'react';
import { encryptMessage, decryptMessage, generatePassphrase } from '@/services/encryptionService';

interface EncryptionContextValue {
  passphrase: string;
  setPassphrase: (p: string) => void;
  isEncrypted: boolean;
  encrypt: (text: string) => Promise<string>;
  decrypt: (text: string) => Promise<string>;
  newPassphrase: () => Promise<string>;
}

const EncryptionContext = createContext<EncryptionContextValue>({
  passphrase: '',
  setPassphrase: () => {},
  isEncrypted: false,
  encrypt: async (t) => t,
  decrypt: async (t) => t,
  newPassphrase: async () => '',
});

export function EncryptionProvider({ children }: { children: React.ReactNode }) {
  const [passphrase, setPassphrase] = useState('');

  const value = useMemo<EncryptionContextValue>(
    () => ({
      passphrase,
      setPassphrase,
      isEncrypted: passphrase.length > 0,
      encrypt: (text) => encryptMessage(text, passphrase),
      decrypt: (text) => decryptMessage(text, passphrase),
      newPassphrase: async () => {
        const p = await generatePassphrase();
        setPassphrase(p);
        return p;
      },
    }),
    [passphrase]
  );

  return <EncryptionContext.Provider value={value}>{children}</EncryptionContext.Provider>;
}

export function useEncryption() {
  return useContext(EncryptionContext);
}
