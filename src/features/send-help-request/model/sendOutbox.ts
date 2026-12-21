import {
  cancelHelpRequest,
  createHelpRequest,
  getMyRequests,
  type HelpRequest,
  isOpen,
  type OutboxItem,
  readOutbox,
  removeFromOutbox,
  updateOutboxItem,
} from "@/entities/help-request";
import { type ApiError, toApiError } from "@/shared/api";
import { getUserId } from "@/shared/session";
import { readDraft, saveDraft } from "./draft";

// Every call goes with the cookies of whoever is signed in now. If that is no
// longer the account the outbox belongs to (its session ended and someone else
// signed in on this device), its requests would be stored under the other
// account: they wait until their own account is back.
const signedInAs = (userId: string) => getUserId() === userId;

export type SendResult =
  | { kind: "sent"; request: HelpRequest }
  | { kind: "retry" } // no network, timeout, 5xx, too many requests: kept
  | { kind: "limit"; limit: number } // 409 OPEN_REQUESTS_LIMIT: dropped
  // 400 or another refusal: dropped. Back in the draft (`draft`) unless the
  // person had started another request there, which is kept.
  | { kind: "invalid"; error: ApiError; draft: boolean }
  | { kind: "blocked"; error: ApiError } // 403: dropped
  | { kind: "session-ended" }; // 401 after the refresh failed: kept

// One holder at a time across this browser's tabs, so two tabs that see the
// network come back do not send the same item together.
const LOCK = "dw-outbox";

// No answer, a server failure, or too many requests for now: worth another try.
const isPassing = (error: ApiError) =>
  error.status <= 0 || error.status >= 500 || error.status === 408 || error.status === 429;

function classify(error: ApiError): SendResult {
  if (isPassing(error)) return { kind: "retry" };
  if (error.status === 401) return { kind: "session-ended" };
  if (error.status === 403) return { kind: "blocked", error };
  if (error.status === 409 && error.code === "OPEN_REQUESTS_LIMIT") {
    return { kind: "limit", limit: Number(error.details?.limit) };
  }
  // A 400, or any other refusal: the same text would get the same answer, so
  // it goes back into the form for the person to fix.
  return { kind: "invalid", error, draft: false };
}

const findItem = (userId: string, id: string) =>
  readOutbox(userId).find((item) => item.clientRequestId === id);

// Sends one item. The try is counted on the device before the call: if the
// app dies on the way, the item already says it may have arrived, and the next
// send carries the same clientRequestId, which the server stores only once.
export async function sendOutboxItem(userId: string, item: OutboxItem): Promise<SendResult> {
  const { clientRequestId, queuedAt, body } = item;
  updateOutboxItem(userId, clientRequestId, { attempts: item.attempts + 1 });

  let result: SendResult;
  let failure: ApiError | null = null;
  try {
    const { request } = await createHelpRequest({ ...body, clientRequestId, queuedAt });
    result = { kind: "sent", request };
  } catch (error) {
    failure = toApiError(error);
    result = classify(failure);
  }

  if (result.kind === "sent") {
    // Cancelled while it was on the way: kept, so the cancel pass that
    // follows cancels it on the server.
    if (!findItem(userId, clientRequestId)?.cancelRequested)
      removeFromOutbox(userId, clientRequestId);
  } else if (result.kind === "invalid") {
    // Only one draft: what the person is writing now wins over the refused one.
    if (!readDraft(userId)) {
      const { location, ...values } = body;
      saveDraft(userId, { values, location });
      result.draft = true;
    }
    removeFromOutbox(userId, clientRequestId);
  } else if (result.kind === "limit" || result.kind === "blocked") {
    removeFromOutbox(userId, clientRequestId);
  } else if (result.kind === "retry") {
    updateOutboxItem(userId, clientRequestId, { lastError: failure?.message ?? null });
  }
  return result;
}

// Items the person cancelled. Never tried: just dropped. Tried: it may be on
// the server, so the account's requests are checked and the one with this id
// cancelled there. False when the server could not be reached (stop for now).
async function runCancels(userId: string): Promise<boolean> {
  const cancelled = readOutbox(userId).filter((item) => item.cancelRequested);
  if (cancelled.length === 0) return true;

  for (const item of cancelled.filter((i) => i.attempts === 0)) {
    removeFromOutbox(userId, item.clientRequestId);
  }
  const tried = cancelled.filter((i) => i.attempts > 0);
  if (tried.length === 0) return true;
  if (!signedInAs(userId)) return false;

  // Not reached, the session ended, or another account signed in meanwhile
  // (its cookies would get a refusal that says nothing about this one).
  const stopsHere = (error: unknown) => {
    const failure = toApiError(error);
    return !signedInAs(userId) || isPassing(failure) || failure.status === 401;
  };

  let requests: HelpRequest[];
  try {
    ({ requests } = await getMyRequests());
  } catch (error) {
    if (stopsHere(error)) return false;
    // Refused: there is nothing this account can cancel.
    for (const item of tried) removeFromOutbox(userId, item.clientRequestId);
    return true;
  }

  for (const item of tried) {
    if (!signedInAs(userId)) return false;
    const arrived = requests.find((r) => r.clientRequestId === item.clientRequestId);
    try {
      if (arrived && isOpen(arrived)) await cancelHelpRequest(arrived.id);
    } catch (error) {
      if (stopsHere(error)) return false;
      // Refused (it was closed meanwhile): nothing left to cancel for this one.
    }
    removeFromOutbox(userId, item.clientRequestId);
  }
  return true;
}

type ResultListener = (userId: string, item: OutboxItem, result: SendResult) => void;
const listeners = new Set<ResultListener>();

// Every result of every flush, wherever it was started (the runner, the form).
export function subscribeSendResults(listener: ResultListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function flushNow(
  userId: string,
  onResult?: (item: OutboxItem, result: SendResult) => void,
): Promise<void> {
  if (navigator.onLine === false || !signedInAs(userId)) return;
  if (!(await runCancels(userId))) return;

  for (const { clientRequestId } of readOutbox(userId)) {
    if (!signedInAs(userId)) return;
    // Read again: another tab may have changed or sent it meanwhile.
    const item = findItem(userId, clientRequestId);
    if (!item || item.cancelRequested) continue;
    const result = await sendOutboxItem(userId, item);
    onResult?.(item, result);
    listeners.forEach((listener) => listener(userId, item, result));
    if (result.kind === "retry" || result.kind === "session-ended") return;
  }
  await runCancels(userId); // cancelled while they were being sent
}

// In this tab too, one flush at a time (and the only guard where the browser
// has no Web Locks).
let running: Promise<void> = Promise.resolve();

// Sends the account's outbox, oldest first, stopping at the first item that
// cannot go through yet so the order is kept.
export function flushOutbox(
  userId: string,
  onResult?: (item: OutboxItem, result: SendResult) => void,
): Promise<void> {
  const work = () => flushNow(userId, onResult);
  const locked = async () => {
    if (typeof navigator !== "undefined" && navigator.locks)
      await navigator.locks.request(LOCK, work);
    else await work();
  };
  const next = running.then(locked, locked);
  running = next.catch(() => undefined);
  return next;
}
