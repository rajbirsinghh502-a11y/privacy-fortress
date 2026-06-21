import { useEffect } from 'react';

export function useFaceGuardian(onMultipleFacesDetected: () => void, enabled = true) {
  useEffect(() => {
    if (!enabled) return;
  }, [enabled, onMultipleFacesDetected]);
}
