import { LocalStorage } from "@raycast/api";
import {
  SENSITIVE_HISTORY_SKIP_IDS,
  OutputHistoryEntry,
  parseOutputHistory,
  prependOutputHistory,
} from "../lib/outputHistory";
import { PipelineDefinition, PipelineStep, savedStep } from "../lib/pipelines";
import { SavedCommandParamsMap, filterPersistableParams, parseSavedCommandParamsMap } from "../lib/stickyParams";
import { CommandDefinition } from "../lib/types";
import { CommandUsageMap } from "../lib/usage";

const MAX_HISTORY_ITEMS = 20;
const COMMAND_USAGE_KEY = "commandUsage.v1";
const COMMAND_FAVORITES_KEY = "commandFavorites.v1";
const PRIVATE_IDS_KEY = "privateCommandIds.v1";

export async function getPrivateIds(): Promise<string[]> {
  const raw = await LocalStorage.getItem<string>(PRIVATE_IDS_KEY);
  if (!raw) return [];
  const ids: unknown = JSON.parse(raw);
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) {
    throw new Error("Cannot read private command preferences");
  }
  return ids;
}

export async function togglePrivateId(id: string) {
  const ids = await getPrivateIds();
  if (SENSITIVE_HISTORY_SKIP_IDS.has(id)) return ids;
  const next = ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id];
  await LocalStorage.setItem(PRIVATE_IDS_KEY, JSON.stringify(next));
  return next;
}

const PIPELINES_KEY = "pipelines.v1";
const LAST_PARAMS_KEY = "lastParams.v1";
const OUTPUT_HISTORY_KEY = "outputHistory.v1";
export const MIN_SLOT_ID = 1;
export const MAX_SLOT_ID = 5;

export async function getHistory(key: string): Promise<string[]> {
  const raw = await LocalStorage.getItem<string>(key);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export async function pushHistory(key: string, value: string): Promise<void> {
  if (!value) {
    return;
  }
  const existing = await getHistory(key);
  const next = [value, ...existing.filter((x) => x !== value)].slice(0, MAX_HISTORY_ITEMS);
  await LocalStorage.setItem(key, JSON.stringify(next));
}

export async function clearHistory(keys: readonly string[]): Promise<void> {
  await Promise.all(keys.map((k) => LocalStorage.removeItem(k)));
}

export function parseSlotId(raw: string | undefined): number {
  const text = raw?.trim() || String(MIN_SLOT_ID);
  const id = /^\d+$/.test(text) ? Number(text) : Number.NaN;
  if (!Number.isInteger(id) || id < MIN_SLOT_ID || id > MAX_SLOT_ID) {
    throw new Error(`Text Slot must be a number between ${MIN_SLOT_ID} and ${MAX_SLOT_ID}.`);
  }
  return id;
}

function slotKey(slotId: number): string {
  return `textSlot.${slotId}`;
}

export async function getTextSlot(slotId: number): Promise<string> {
  return (await LocalStorage.getItem<string>(slotKey(slotId))) ?? "";
}

export async function setTextSlot(slotId: number, content: string): Promise<void> {
  await LocalStorage.setItem(slotKey(slotId), content);
}

export async function getCommandUsage(): Promise<CommandUsageMap> {
  const raw = await LocalStorage.getItem<string>(COMMAND_USAGE_KEY);
  if (!raw) {
    return {};
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const result: CommandUsageMap = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (
        entry &&
        typeof entry === "object" &&
        "count" in entry &&
        "lastUsedAt" in entry &&
        typeof (entry as { count: unknown }).count === "number" &&
        typeof (entry as { lastUsedAt: unknown }).lastUsedAt === "number" &&
        Number.isFinite((entry as { count: number }).count) &&
        Number.isFinite((entry as { lastUsedAt: number }).lastUsedAt) &&
        (entry as { count: number }).count > 0 &&
        (entry as { lastUsedAt: number }).lastUsedAt > 0
      ) {
        result[id] = {
          count: (entry as { count: number }).count,
          lastUsedAt: (entry as { lastUsedAt: number }).lastUsedAt,
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

export async function recordCommandUsage(commandId: string, nowMs = Date.now()): Promise<CommandUsageMap> {
  const usage = await getCommandUsage();
  const prev = usage[commandId];
  usage[commandId] = {
    count: (prev?.count ?? 0) + 1,
    lastUsedAt: nowMs,
  };
  await LocalStorage.setItem(COMMAND_USAGE_KEY, JSON.stringify(usage));
  return usage;
}

export async function clearCommandUsage(): Promise<void> {
  await LocalStorage.removeItem(COMMAND_USAGE_KEY);
}

export async function getFavoriteCommands(): Promise<string[]> {
  const raw = await LocalStorage.getItem<string>(COMMAND_FAVORITES_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

export async function toggleFavoriteCommand(commandId: string): Promise<string[]> {
  const favorites = await getFavoriteCommands();
  const next = favorites.includes(commandId) ? favorites.filter((id) => id !== commandId) : [...favorites, commandId];
  await LocalStorage.setItem(COMMAND_FAVORITES_KEY, JSON.stringify(next));
  return next;
}

export async function clearFavoriteCommands(): Promise<void> {
  await LocalStorage.removeItem(COMMAND_FAVORITES_KEY);
}

function isValidPipelineStep(value: unknown): value is PipelineStep {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const candidate = value as { commandId?: unknown; params?: unknown };
  if (typeof candidate.commandId !== "string" || candidate.commandId.length === 0) {
    return false;
  }
  if (!candidate.params || typeof candidate.params !== "object" || Array.isArray(candidate.params)) {
    return false;
  }
  return Object.values(candidate.params).every((v) => typeof v === "string");
}

function isValidPipelineDefinition(value: unknown): value is PipelineDefinition {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }
  const candidate = value as {
    id?: unknown;
    name?: unknown;
    description?: unknown;
    builtIn?: unknown;
    steps?: unknown;
  };
  if (typeof candidate.id !== "string" || candidate.id.length === 0) {
    return false;
  }
  if (typeof candidate.name !== "string" || candidate.name.length === 0) {
    return false;
  }
  if (candidate.description !== undefined && typeof candidate.description !== "string") {
    return false;
  }
  if (candidate.builtIn !== undefined && typeof candidate.builtIn !== "boolean") {
    return false;
  }
  return Array.isArray(candidate.steps) && candidate.steps.every(isValidPipelineStep);
}

export async function getSavedPipelines(): Promise<PipelineDefinition[]> {
  const raw = await LocalStorage.getItem<string>(PIPELINES_KEY);
  if (!raw) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(isValidPipelineDefinition).map((p) => ({ ...p, steps: p.steps.map(savedStep) }));
  } catch {
    return [];
  }
}

export async function savePipeline(pipeline: PipelineDefinition): Promise<PipelineDefinition[]> {
  const existing = await getSavedPipelines();
  pipeline = { ...pipeline, steps: pipeline.steps.map(savedStep) };
  const idx = existing.findIndex((p) => p.id === pipeline.id);
  const next = idx >= 0 ? existing.map((p, i) => (i === idx ? pipeline : p)) : [...existing, pipeline];
  await LocalStorage.setItem(PIPELINES_KEY, JSON.stringify(next));
  return next;
}

export async function deletePipeline(id: string): Promise<PipelineDefinition[]> {
  const existing = await getSavedPipelines();
  const next = existing.filter((p) => p.id !== id);
  await LocalStorage.setItem(PIPELINES_KEY, JSON.stringify(next));
  return next;
}

export async function getAllSavedCommandParams(): Promise<SavedCommandParamsMap> {
  const raw = await LocalStorage.getItem<string>(LAST_PARAMS_KEY);
  const parsed = parseSavedCommandParamsMap(raw);
  for (const [commandId, params] of Object.entries(parsed)) {
    parsed[commandId] = savedStep({ commandId, params }).params;
  }
  return parsed;
}

export async function getSavedCommandParams(commandId: string): Promise<Record<string, string> | undefined> {
  const all = await getAllSavedCommandParams();
  return all[commandId];
}

export async function saveCommandParams(
  command: CommandDefinition,
  params: Record<string, string>,
): Promise<SavedCommandParamsMap> {
  const filtered = filterPersistableParams(command, params);
  const existing = await getAllSavedCommandParams();
  if (Object.keys(filtered).length === 0) {
    return existing;
  }
  const next: SavedCommandParamsMap = { ...existing, [command.id]: filtered };
  await LocalStorage.setItem(LAST_PARAMS_KEY, JSON.stringify(next));
  return next;
}

export async function resetCommandParams(commandId: string): Promise<SavedCommandParamsMap> {
  const existing = await getAllSavedCommandParams();
  if (!Object.prototype.hasOwnProperty.call(existing, commandId)) {
    return existing;
  }
  const next: SavedCommandParamsMap = { ...existing };
  delete next[commandId];
  await LocalStorage.setItem(LAST_PARAMS_KEY, JSON.stringify(next));
  return next;
}

export async function getOutputHistory(): Promise<OutputHistoryEntry[]> {
  const raw = await LocalStorage.getItem<string>(OUTPUT_HISTORY_KEY);
  return parseOutputHistory(raw);
}

export async function recordOutputHistoryEntry(entry: OutputHistoryEntry | null): Promise<OutputHistoryEntry[]> {
  const existing = await getOutputHistory();
  if (entry === null) {
    return existing;
  }
  const next = prependOutputHistory(existing, entry);
  await LocalStorage.setItem(OUTPUT_HISTORY_KEY, JSON.stringify(next));
  return next;
}

export async function deleteOutputHistoryEntry(id: string): Promise<OutputHistoryEntry[]> {
  const existing = await getOutputHistory();
  const next = existing.filter((entry) => entry.id !== id);
  await LocalStorage.setItem(OUTPUT_HISTORY_KEY, JSON.stringify(next));
  return next;
}

export async function clearOutputHistory(): Promise<void> {
  await LocalStorage.removeItem(OUTPUT_HISTORY_KEY);
}
