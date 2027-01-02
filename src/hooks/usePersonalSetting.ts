import { useCallback, useEffect, useState } from 'react';
import { useITSM } from '../context/ITSMContext';
import { SERVER_MODE } from '../lib/serverMode';

export type PersonalSettingId = 'read-notifications' | 'recent-services' | 'course-progress' | 'telephony';

/**
 * Something that belongs to one person, like which notifications they have read. It follows them to every
 * device on a server, and stays under browserKey in the browser edition.
 */
export function usePersonalSetting<T>(
  id: PersonalSettingId,
  browserKey: string,
  fallback: T,
): [T, (change: (value: T) => T) => void] {
  const { personalSettings, changePersonalSetting } = useITSM();
  const read = useCallback((): T => {
    try {
      const saved = SERVER_MODE ? null : localStorage.getItem(browserKey);
      return saved ? (JSON.parse(saved) as T) : fallback;
    } catch {
      return fallback;
    }
  }, [browserKey, fallback]);
  const [local, setLocal] = useState<T>(read);
  useEffect(() => setLocal(read()), [read]);

  const change = useCallback(
    (update: (value: T) => T) => {
      if (SERVER_MODE) {
        changePersonalSetting(id, value => update((value as T | undefined) ?? fallback));
        return;
      }
      setLocal(value => {
        const next = update(value);
        try {
          localStorage.setItem(browserKey, JSON.stringify(next));
        } catch {
          // The browser's storage is full or blocked, so it lasts until the page is closed.
        }
        return next;
      });
    },
    [browserKey, changePersonalSetting, fallback, id],
  );
  return [SERVER_MODE ? ((personalSettings[id] as T | undefined) ?? fallback) : local, change];
}
