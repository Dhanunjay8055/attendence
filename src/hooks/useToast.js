import { useCallback, useEffect, useRef, useState } from 'react';

function makeToastId() {
  const rand = Math.random().toString(36).slice(2, 8);
  return `toast-${Date.now().toString(36)}-${rand}`;
}

export function useToast(durationMs = 6500) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  useEffect(() => {
    const timersMap = timersRef.current;
    return () => {
      for (const timerId of timersMap.values()) {
        window.clearTimeout(timerId);
      }
      timersMap.clear();
    };
  }, []);

  const dismissToast = useCallback((id) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toastPayload) => {
      const id = makeToastId();
      const item = { id, ...toastPayload };
      setToasts((prev) => [...prev.slice(-2), item]);
      const timerId = window.setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, durationMs);
      timersRef.current.set(id, timerId);
      return id;
    },
    [durationMs],
  );

  return { toasts, pushToast, dismissToast };
}
