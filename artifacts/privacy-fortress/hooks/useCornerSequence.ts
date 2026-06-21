import { useRef } from 'react';
import { CORNER_SEQUENCE, SEQUENCE_TIMEOUT_MS } from '@/constants';

type Corner = 'TL' | 'TR' | 'BL' | 'BR';

export function useCornerSequence(onSequenceComplete: () => void) {
  const progressRef = useRef<number>(0);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function resetProgress() {
    progressRef.current = 0;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }

  function scheduleReset() {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(resetProgress, SEQUENCE_TIMEOUT_MS);
  }

  function onCornerTap(corner: Corner) {
    const expected = CORNER_SEQUENCE[progressRef.current];
    if (corner === expected) {
      progressRef.current += 1;
      if (progressRef.current >= CORNER_SEQUENCE.length) {
        resetProgress();
        onSequenceComplete();
      } else {
        scheduleReset();
      }
    } else {
      if (corner === CORNER_SEQUENCE[0]) {
        progressRef.current = 1;
        scheduleReset();
      } else {
        resetProgress();
      }
    }
  }

  return { onCornerTap };
}
