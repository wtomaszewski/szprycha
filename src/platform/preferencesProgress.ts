import { Capacitor } from '@capacitor/core';
import { Preferences } from '@capacitor/preferences';

export interface ProfileRecords {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
}

export type UpdateProgress = <T>(
  edit: (records: ProfileRecords) => Promise<T>,
) => Promise<T>;

export function preferencesProgress(
  preferences: Pick<typeof Preferences, 'get' | 'set' | 'remove'>,
): UpdateProgress {
  // One queue for all profiles, including edits to the shared index.
  let pending = Promise.resolve();
  return (edit) => {
    const write = pending.then(async () => {
      const previous = new Map<string, string | null>();
      const changes = new Map<string, string | null>();
      const save = (key: string, value: string | null) =>
        value === null
          ? preferences.remove({ key })
          : preferences.set({ key, value });
      const result = await edit({
        async get(key) {
          const { value } = await preferences.get({ key });
          previous.set(key, value);
          if (value === null) return undefined;
          try {
            return JSON.parse(value) as unknown;
          } catch {
            return null;
          }
        },
        async put(key, value) {
          changes.set(key, JSON.stringify(value));
        },
        async remove(key) {
          changes.set(key, null);
        },
      });
      // Preferences has no transactions. Restore earlier writes if the
      // second half of a record/index update fails.
      const written: string[] = [];
      try {
        for (const [key, value] of changes) {
          if (!previous.has(key))
            previous.set(key, (await preferences.get({ key })).value);
          await save(key, value);
          written.push(key);
        }
      } catch (error) {
        for (const key of written.reverse())
          await save(key, previous.get(key)!);
        throw error;
      }
      return result;
    });
    pending = write.then(
      () => {},
      () => {},
    );
    return write;
  };
}

export const nativeProgress = Capacitor.isNativePlatform()
  ? preferencesProgress(Preferences)
  : undefined;
