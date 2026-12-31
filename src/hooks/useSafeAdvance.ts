import { useRef, useEffect, useCallback } from 'react';

// Ensures round/phase transitions NEVER deadlock if speech onEnd is interrupted
// (e.g. accidental rapid tap, browser audio interrupt, or Safari suspension).
// Executes the advance callback at most once, either when speech ends OR when
// the failsafe timer fires, and cleans up automatically on unmount / reset.
export function useSafeAdvance() {
  const advancingRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  }, []);

  const reset = useCallback(() => {
    advancingRef.current = false;
    clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    return () => {
      advancingRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  const beginAdvance = useCallback(
    (
      action: () => void,
      options?: { delayAfterSpeechMs?: number; failsafeMs?: number }
    ): { onSpeechEnd: () => void } => {
      clearTimers();
      advancingRef.current = true;
      let fired = false;

      const runOnce = () => {
        if (fired) return;
        fired = true;
        clearTimers();
        advancingRef.current = false;
        action();
      };

      const failsafeMs = options?.failsafeMs ?? 6500;
      const delayMs = options?.delayAfterSpeechMs ?? 450;

      const failsafeId = window.setTimeout(runOnce, failsafeMs);
      timersRef.current.push(failsafeId);

      return {
        onSpeechEnd: () => {
          if (fired) return;
          const postId = window.setTimeout(runOnce, delayMs);
          timersRef.current.push(postId);
        },
      };
    },
    [clearTimers]
  );

  return { advancingRef, beginAdvance, reset };
}
