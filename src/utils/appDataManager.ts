import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CURRENCY_PREFERENCES_KEY,
  CURRENCY_RATES_CACHE_KEY,
} from "./currency";

export const HISTORY_STORAGE_KEY = "@calcpro/history_v1";
export const FAVORITE_TOOLS_KEY = "@calcpro/favorite_tools_v1";
export const THEME_PREFERENCES_KEY = "@calcpro/theme_preferences_v1";
export const GRAPH_HISTORY_KEY = "@calcpro/graph_history_v1";
export const UNIT_PREFS_KEY = "@calcpro/unit_converter_v2";

export const APP_STORAGE_KEYS = [
  HISTORY_STORAGE_KEY,
  FAVORITE_TOOLS_KEY,
  THEME_PREFERENCES_KEY,
  GRAPH_HISTORY_KEY,
  UNIT_PREFS_KEY,
  CURRENCY_RATES_CACHE_KEY,
  CURRENCY_PREFERENCES_KEY,
] as const;

export type AppStorageKey = (typeof APP_STORAGE_KEYS)[number];

export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  removeItem(key: string): Promise<void>;
  getAllKeys?(): Promise<readonly string[]>;
  multiRemove?(keys: readonly string[]): Promise<void>;
  multiGet?(keys: readonly string[]): Promise<readonly (readonly [string, string | null])[]>;
}

export interface ClearAllDataResult {
  success: boolean;
  clearedKeys: string[];
  failedKeys: string[];
  error?: string;
}

export interface ClearAllDataOptions {
  storage?: StorageAdapter;
  keys?: readonly string[];
  onResetMemoryState?: () => void | Promise<void>;
}

declare const __DEV__: boolean | undefined;

let isClearingInProgress = false;

function logDevError(message: string, error: unknown): void {
  if (typeof __DEV__ !== "undefined" && __DEV__) {
    console.error(`[appDataManager] ${message}`, error);
  }
}

export function isClearAllDataInProgress(): boolean {
  return isClearingInProgress;
}

/**
 * Removes all application-owned persisted storage keys, verifies deletion,
 * and resets in-memory state. Uses an explicit key registry rather than
 * AsyncStorage.clear() so unrelated library or SDK keys are preserved.
 */
export async function clearAllAppData(
  options: ClearAllDataOptions = {},
): Promise<ClearAllDataResult> {
  if (isClearingInProgress) {
    return {
      success: false,
      clearedKeys: [],
      failedKeys: [],
      error: "Clear All Data is already in progress.",
    };
  }

  isClearingInProgress = true;
  const storage: StorageAdapter = options.storage ?? AsyncStorage;
  let prefixedKeys: string[] = [];
  if (!options.keys && typeof storage.getAllKeys === "function") {
    try {
      const allKeys = await storage.getAllKeys();
      prefixedKeys = allKeys.filter((k) => k.startsWith("@calcpro/"));
    } catch (error) {
      logDevError("getAllKeys failed; proceeding with explicit APP_STORAGE_KEYS", error);
    }
  }
  const targetKeys = [...new Set([...(options.keys ?? APP_STORAGE_KEYS), ...prefixedKeys])];
  const clearedKeys: string[] = [];
  const failedKeys: string[] = [];

  try {
    if (targetKeys.length > 0) {
      let bulkFailed = false;
      if (typeof storage.multiRemove === "function") {
        try {
          await storage.multiRemove(targetKeys);
        } catch (error) {
          bulkFailed = true;
          logDevError("multiRemove failed; falling back to per-key removal", error);
        }
      } else {
        bulkFailed = true;
      }

      if (bulkFailed) {
        await Promise.all(
          targetKeys.map(async (key) => {
            try {
              await storage.removeItem(key);
            } catch (error) {
              failedKeys.push(key);
              logDevError(`Failed to remove key "${key}"`, error);
            }
          }),
        );
      }

      // Verify every owned key is actually absent after deletion
      let entries: readonly (readonly [string, string | null])[] = [];
      if (typeof storage.multiGet === "function") {
        try {
          entries = await storage.multiGet(targetKeys);
        } catch (error) {
          logDevError("multiGet verification failed; falling back to getItem", error);
          entries = await Promise.all(
            targetKeys.map(async (key) => {
              try {
                return [key, await storage.getItem(key)] as const;
              } catch {
                return [key, "__VERIFY_ERROR__"] as const;
              }
            }),
          );
        }
      } else {
        entries = await Promise.all(
          targetKeys.map(async (key) => {
            try {
              return [key, await storage.getItem(key)] as const;
            } catch {
              return [key, "__VERIFY_ERROR__"] as const;
            }
          }),
        );
      }

      for (const [key, value] of entries) {
        if (value === null) {
          if (!failedKeys.includes(key)) clearedKeys.push(key);
        } else if (!failedKeys.includes(key)) {
          failedKeys.push(key);
        }
      }
    }

    if (failedKeys.length > 0) {
      return {
        success: false,
        clearedKeys,
        failedKeys,
        error: `Could not remove ${failedKeys.length} storage item(s). Please try again.`,
      };
    }

    if (options.onResetMemoryState) {
      await options.onResetMemoryState();
    }

    return {
      success: true,
      clearedKeys,
      failedKeys: [],
    };
  } catch (error) {
    logDevError("Unexpected error during clearAllAppData", error);
    return {
      success: false,
      clearedKeys,
      failedKeys: failedKeys.length > 0 ? failedKeys : targetKeys,
      error: "Could not clear app data. Please try again.",
    };
  } finally {
    isClearingInProgress = false;
  }
}
