import { useEffect, useState } from 'react';

/** True until the given time (epoch milliseconds), then false; re-renders once when it passes. */
const useUntil = (time: number): boolean => {
  const [waiting, setWaiting] = useState(() => Date.now() < time);

  useEffect(() => {
    const remaining = time - Date.now();
    setWaiting(remaining > 0);
    if (remaining <= 0) return;
    const timer = setTimeout(() => setWaiting(false), remaining);
    return () => clearTimeout(timer);
  }, [time]);

  return waiting;
};

export default useUntil;
