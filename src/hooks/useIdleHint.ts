import { useState, useEffect } from 'react';

// Unified self-explanatory idle demo hook:
// Keeps the screen calm while the child is active; if stuck for delayMs, shows a gentle animated hand demo!
export function useIdleHint(enabled: boolean, resetKey: string | number, delayMs = 6000): boolean {
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setShowHint(false);
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      setShowHint(true);
    }, delayMs);
    return () => clearTimeout(timer);
  }, [enabled, resetKey, delayMs]);

  return showHint;
}
