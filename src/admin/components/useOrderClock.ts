import { useEffect, useState } from 'react';

export function useOrderClock(enabled: boolean) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    const updateClock = () => setNow(Date.now());
    const firstUpdate = window.setTimeout(updateClock, 0);
    const timer = window.setInterval(updateClock, 30000);
    return () => {
      window.clearTimeout(firstUpdate);
      window.clearInterval(timer);
    };
  }, [enabled]);
  return now;
}
