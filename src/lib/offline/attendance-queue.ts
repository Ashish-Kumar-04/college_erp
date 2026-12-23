"use client";

import { openDB, type IDBPDatabase } from "idb";

export interface OfflineAttendancePayload {
  client_temp_id: string;
  section_id: string;
  attendance_date: string;
  period_id: string | null;
  entries: Array<{
    student_id: string;
    status: "present" | "absent" | "late" | "excused";
    remarks?: string;
  }>;
  queued_at: string;
}

const DB_NAME = "schoolos-offline";
const DB_VERSION = 1;
const STORE = "attendance_queue";

async function getDb(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: "client_temp_id" });
      }
    },
  });
}

export async function enqueueAttendanceBatch(item: OfflineAttendancePayload): Promise<void> {
  const db = await getDb();
  await db.put(STORE, item);
}

export async function getPendingAttendanceBatches(): Promise<OfflineAttendancePayload[]> {
  const db = await getDb();
  return db.getAll(STORE);
}

export async function removePendingAttendanceBatch(clientTempId: string): Promise<void> {
  const db = await getDb();
  await db.delete(STORE, clientTempId);
}
