import { CommandDefinition } from "./types";

export const MAX_OUTPUT_HISTORY_ITEMS = 25;
export const MAX_HISTORY_FIELD_BYTES = 50 * 1024;
export const SENSITIVE_HISTORY_SKIP_IDS: ReadonlySet<string> = new Set([
  "textPowerTools.jwt",
  "textPowerTools.generateRandomString",
  "textPowerTools.redactObfuscate",
]);

export function isSensitiveRun(commandId: string, steps: readonly string[] = [], extra: readonly string[] = []) {
  const protectedId = (id: string) => SENSITIVE_HISTORY_SKIP_IDS.has(id) || extra.includes(id);
  return protectedId(commandId) || steps.some(protectedId);
}

export interface OutputHistoryEntry {
  id: string;
  commandId: string;
  commandTitle: string;
  timestamp: number;
  output: string;
  input?: string;
  params?: Record<string, string>;
  isPipeline?: boolean;
  stepCount?: number;
  message?: string;
}

export interface BuildOutputHistoryEntryArgs {
  commandId: string;
  commandTitle: string;
  kind: CommandDefinition["kind"];
  output: string;
  input?: string;
  params?: Record<string, string>;
  sideEffectOnly?: boolean;
  isPipeline?: boolean;
  stepCount?: number;
  message?: string;
  stepIds?: readonly string[];
  sensitiveIds?: readonly string[];
  nowMs?: number;
  id?: string;
}

function byteLengthUtf8(text: string): number {
  return Buffer.byteLength(text, "utf8");
}

function generateEntryId(nowMs: number): string {
  return `hist.${nowMs.toString(36)}.${Math.random().toString(36).slice(2, 8)}`;
}

export function buildOutputHistoryEntry(args: BuildOutputHistoryEntryArgs): OutputHistoryEntry | null {
  if (args.sideEffectOnly) {
    return null;
  }
  if (args.kind === "clearHistory" || args.kind === "setSlot" || args.kind === "pasteSlot") {
    return null;
  }
  if (isSensitiveRun(args.commandId, args.stepIds, args.sensitiveIds)) {
    return null;
  }
  if (byteLengthUtf8(args.output) > MAX_HISTORY_FIELD_BYTES) {
    return null;
  }

  const nowMs = args.nowMs ?? Date.now();
  const entry: OutputHistoryEntry = {
    id: args.id ?? generateEntryId(nowMs),
    commandId: args.commandId,
    commandTitle: args.commandTitle,
    timestamp: nowMs,
    output: args.output,
  };

  const shouldIncludeInput =
    args.kind !== "generate" && args.input !== undefined && byteLengthUtf8(args.input) <= MAX_HISTORY_FIELD_BYTES;

  if (shouldIncludeInput) {
    entry.input = args.input;
  }

  if (args.params && Object.keys(args.params).length > 0) {
    entry.params = { ...args.params };
  }
  if (args.isPipeline) {
    entry.isPipeline = true;
  }
  if (args.stepCount !== undefined) {
    entry.stepCount = args.stepCount;
  }
  if (args.message) {
    entry.message = args.message;
  }

  return entry;
}

export function prependOutputHistory(
  existing: readonly OutputHistoryEntry[],
  entry: OutputHistoryEntry,
  limit = MAX_OUTPUT_HISTORY_ITEMS,
): OutputHistoryEntry[] {
  if (limit <= 0) {
    return [];
  }
  const first = existing[0];
  if (first && first.commandId === entry.commandId && first.output === entry.output && first.input === entry.input) {
    return [entry, ...existing.slice(1)].slice(0, limit);
  }
  return [entry, ...existing].slice(0, limit);
}

function isValidStringMap(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  return Object.values(value).every((v) => typeof v === "string");
}

function isValidOutputHistoryEntry(value: unknown): value is OutputHistoryEntry {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const c = value as Record<string, unknown>;
  if (typeof c.id !== "string" || !c.id) {
    return false;
  }
  if (typeof c.commandId !== "string" || !c.commandId) {
    return false;
  }
  if (typeof c.commandTitle !== "string" || !c.commandTitle) {
    return false;
  }
  if (typeof c.timestamp !== "number" || !Number.isFinite(c.timestamp)) {
    return false;
  }
  if (typeof c.output !== "string") {
    return false;
  }
  if (c.input !== undefined && typeof c.input !== "string") {
    return false;
  }
  if (c.params !== undefined && !isValidStringMap(c.params)) {
    return false;
  }
  if (c.isPipeline !== undefined && typeof c.isPipeline !== "boolean") {
    return false;
  }
  if (c.stepCount !== undefined && (typeof c.stepCount !== "number" || !Number.isFinite(c.stepCount))) {
    return false;
  }
  if (c.message !== undefined && typeof c.message !== "string") {
    return false;
  }
  return true;
}

export function parseOutputHistory(raw: string | undefined): OutputHistoryEntry[] {
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidOutputHistoryEntry).slice(0, MAX_OUTPUT_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

export function formatRelativeTimestamp(timestamp: number, nowMs = Date.now()): string {
  const diffMs = Math.max(0, nowMs - timestamp);
  const seconds = Math.floor(diffMs / 1000);
  if (seconds < 60) {
    return "Just now";
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes}m ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  if (hours < 48) {
    return "Yesterday";
  }
  return new Date(timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
