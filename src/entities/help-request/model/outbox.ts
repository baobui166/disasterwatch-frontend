import { useCallback, useSyncExternalStore } from "react";
import { STORAGE_KEYS } from "@/shared/config";
import type { NewHelpRequest } from "./types";

// Requests the person pressed Send on that have not reached the server yet.
// Kept per account in localStorage so they survive closing the app, and sent
// by the outbox runner (features/send-help-request) when there is a network.
export interface OutboxItem {
  clientRequestId: string;
  body: NewHelpRequest;
  queuedAt: string; // ISO, when Send was pressed
  attempts: number; // calls to the API tried so far
  lastError: string | null;
  cancelRequested: boolean;
}

const EMPTY: OutboxItem[] = [];

// Some browsers refuse storage (private mode, full): what could not be written
// lives here until the page is reloaded, and wins over storage meanwhile.
const memory = new Map<string, string>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

function readRaw(key: string): string | null {
  if (memory.has(key)) return memory.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

// The last parsed value per key, so the same text gives the same array
// (useSyncExternalStore needs a stable snapshot).
const parsed = new Map<string, { raw: string | null; items: OutboxItem[] }>();

function parse(raw: string | null): OutboxItem[] {
  if (!raw) return EMPTY;
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? (value as OutboxItem[]) : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function readOutbox(userId: string): OutboxItem[] {
  const key = STORAGE_KEYS.outbox(userId);
  const raw = readRaw(key);
  const cached = parsed.get(key);
  if (cached && cached.raw === raw) return cached.items;
  const items = parse(raw);
  parsed.set(key, { raw, items });
  return items;
}

function write(userId: string, items: OutboxItem[]) {
  const key = STORAGE_KEYS.outbox(userId);
  const raw = items.length > 0 ? JSON.stringify(items) : null;
  try {
    if (raw === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, raw);
    memory.delete(key);
  } catch {
    if (raw === null) memory.delete(key);
    else memory.set(key, raw);
  }
  emit();
}

export function addToOutbox(userId: string, body: NewHelpRequest, now = new Date()): OutboxItem {
  const item: OutboxItem = {
    clientRequestId: crypto.randomUUID(),
    body,
    queuedAt: now.toISOString(),
    attempts: 0,
    lastError: null,
    cancelRequested: false,
  };
  write(userId, [...readOutbox(userId), item]);
  return item;
}

export function updateOutboxItem(userId: string, id: string, patch: Partial<OutboxItem>): void {
  write(
    userId,
    readOutbox(userId).map((item) => (item.clientRequestId === id ? { ...item, ...patch } : item)),
  );
}

export function removeFromOutbox(userId: string, id: string): void {
  write(
    userId,
    readOutbox(userId).filter((item) => item.clientRequestId !== id),
  );
}

// The person cancels a waiting request. Never tried: it cannot be on the
// server, so it goes at once. Tried: it may have arrived, so it is only
// marked, and the runner cancels it on the server when it can.
export function cancelOutboxItem(userId: string, id: string): void {
  const item = readOutbox(userId).find((i) => i.clientRequestId === id);
  if (!item) return;
  if (mayHaveArrived(item)) updateOutboxItem(userId, id, { cancelRequested: true });
  else removeFromOutbox(userId, id);
}

// Another tab changed an outbox (or cleared storage): tell this tab's readers.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key.startsWith(STORAGE_KEYS.outbox(""))) emit();
  });
}

export function subscribeOutbox(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useOutbox(userId: string | null): OutboxItem[] {
  const snapshot = useCallback(() => (userId ? readOutbox(userId) : EMPTY), [userId]);
  return useSyncExternalStore(subscribeOutbox, snapshot, () => EMPTY);
}

// An item whose send was tried may have reached the server, the answer lost
// on the way: cancelling it then means cancelling on the server too.
export const mayHaveArrived = (item: OutboxItem) => item.attempts > 0;
