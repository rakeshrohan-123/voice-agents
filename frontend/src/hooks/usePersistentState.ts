import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

/** localStorage-backed state so UI-only modules survive navigation during the UI phase. */
export function usePersistentState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      /* ignore corrupted storage */
    }
    return initial;
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable – keep in memory */
    }
  }, [key, value]);

  return [value, setValue];
}
