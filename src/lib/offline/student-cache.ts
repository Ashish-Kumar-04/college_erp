"use client";

import { openDB, type IDBPDatabase } from "idb";

const DB_NAME = "schoolos-student-cache";
const DB_VERSION = 1;
const STORE = "kv";

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE);
      }
    },
  });
}

export async function cacheStudentValue<T>(key: string, value: T): Promise<void> {
  try {
    const db = await getDb();
    await db.put(STORE, value, key);
  } catch {
    // Ignore storage quota / private mode failures gracefully
  }
}

export async function readCachedStudentValue<T>(key: string): Promise<T | null> {
  try {
    const db = await getDb();
    return ((await db.get(STORE, key)) as T | undefined) ?? null;
  } catch {
    return null;
  }
}
