import { useOutboxRunner } from "@/features/send-help-request";

// Sends requests waiting on this device, whatever page is open.
export function OutboxRunner(): null {
  useOutboxRunner();
  return null;
}
