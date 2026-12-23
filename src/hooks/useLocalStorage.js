import { useCallback, useState } from 'react';

/**
 * Persists JSON-serializable state to localStorage with optional runtime validation.
 * @param {string} key
 * @param {Function} getInitialValue
 * @param {Function} [validator]
 */
export function useLocalStorage(key, getInitialValue, validator) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const rawText = window.localStorage.getItem(key);
      if (rawText) {
        const parsed = JSON.parse(rawText);
        if (validator) {
          const check = validator(parsed);
          if (check.valid) {
            return check.state;
          }
        } else {
          return parsed;
        }
      }
    } catch {
      // Fall back to clean initial value if localStorage is unavailable or corrupt
    }
    return typeof getInitialValue === 'function'
      ? getInitialValue()
      : getInitialValue;
  });

  const persistValue = useCallback(
    (nextValue) => {
      setStoredValue(nextValue);
      try {
        window.localStorage.setItem(key, JSON.stringify(nextValue));
      } catch {
        // Ignore storage quota errors gracefully
      }
    },
    [key],
  );

  return [storedValue, persistValue];
}
