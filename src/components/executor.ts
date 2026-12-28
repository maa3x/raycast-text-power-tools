import { Clipboard, PopToRootType, Toast, getSelectedText, showHUD, showToast } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { runDefinition } from "../lib/execute";
import { ResolvedInputSource } from "../lib/inputSource";
import { buildOutputHistoryEntry, isSensitiveRun } from "../lib/outputHistory";
import { filterPersistableParams } from "../lib/stickyParams";
import { HistoryClearScope } from "../lib/transforms/historyFilter";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { getRecordOutputHistory, getTransformSettings } from "./settings";
import {
  clearHistory,
  getPrivateIds,
  getTextSlot,
  parseSlotId,
  pushHistory,
  recordCommandUsage,
  recordOutputHistoryEntry,
  saveCommandParams,
  saveLastOperation,
  setTextSlot,
} from "./storage";

export type DeliveryMode = "paste" | "copy";
export type { ResolvedInputSource } from "../lib/inputSource";

export interface DeliveryOptions {
  useHUD?: boolean;
}

export interface ExecuteCommandOptions {
  saveStickyParams?: boolean;
  recordHistory?: boolean;
  recordLastOperation?: boolean;
  chainSteps?: readonly { commandId: string }[];
  preview?: ExecutionResult;
}

function formatDeliveryMessage(base: string, warning?: string): string {
  return warning ? `${base} — Warning: ${warning}` : base;
}

export function commandNeedsInput(command: CommandDefinition): boolean {
  return command.kind === "transform" || command.kind === "setSlot";
}

export async function readInputAndClipboard(
  options: { readSelection?: boolean } = {},
): Promise<{ input: string; clipboard: string; resolvedSource: ResolvedInputSource }> {
  const clipboard = (await Clipboard.readText()) ?? "";
  let input = clipboard;
  let resolvedSource: ResolvedInputSource = clipboard ? "clipboard" : "empty";
  if (options.readSelection !== false) {
    try {
      const selected = await getSelectedText();
      if (selected) {
        input = selected;
        resolvedSource = "selection";
      }
    } catch {
      // No selection available; fall back to clipboard
    }
  }
  return { input, clipboard, resolvedSource };
}

export async function executeCommandDefinition(
  definition: CommandDefinition,
  params: Record<string, string>,
  currentInput: string,
  currentClipboard: string,
  options: ExecuteCommandOptions = {},
): Promise<ExecutionResult> {
  const settings = getTransformSettings();
  let res: ExecutionResult;

  switch (definition.kind) {
    case "clearHistory": {
      const rawScope = params.scope;
      const scope: HistoryClearScope = rawScope === "filter" || rawScope === "extract" ? rawScope : "both";
      const rawDays = params.olderThanDays?.trim();
      const olderThanDays = rawDays ? Number(rawDays) : 0;
      if (!Number.isFinite(olderThanDays) || olderThanDays < 0) {
        throw new Error("Older Than Days must be a non-negative number.");
      }
      await clearHistory(definition.historyKeys, { scope, olderThanDays });
      const scopeLabel = scope === "filter" ? "filter" : scope === "extract" ? "extract" : "filter & extract";
      const ageLabel = olderThanDays > 0 ? ` older than ${olderThanDays} day${olderThanDays === 1 ? "" : "s"}` : "";
      res = {
        output: "",
        message: `Cleared ${scopeLabel} history${ageLabel}`,
        sideEffectOnly: true,
      };
      break;
    }
    case "setSlot": {
      const slotId = parseSlotId(params.slot);
      const incoming = params.content || currentInput;
      if (params.mode === "append") {
        const existing = await getTextSlot(slotId);
        const separator = params.separator !== undefined ? params.separator : "\n";
        const content = existing ? `${existing}${separator}${incoming}` : incoming;
        await setTextSlot(slotId, content);
        res = {
          output: content,
          message: `Appended to Text Slot ${slotId}`,
          sideEffectOnly: true,
        };
      } else {
        await setTextSlot(slotId, incoming);
        res = {
          output: incoming,
          message: `Saved to Text Slot ${slotId}`,
          sideEffectOnly: true,
        };
      }
      break;
    }
    case "pasteSlot": {
      const slotId = parseSlotId(params.slot);
      const content = await getTextSlot(slotId);
      if (!content) {
        throw new Error(`Text Slot ${slotId} is empty.`);
      }
      res = {
        output: content,
        message: `Text Slot ${slotId}`,
      };
      break;
    }
    case "transform":
    case "generate":
      res =
        options.preview ??
        runDefinition(definition, {
          input: currentInput,
          clipboard: currentClipboard,
          params,
          settings,
        });
      break;
  }

  const stepIds = options.chainSteps?.map((step) => step.commandId);
  const persistable = filterPersistableParams(definition, params);
  try {
    const privateRun = isSensitiveRun(definition.id, stepIds, await getPrivateIds());
    if (!privateRun) {
      for (const p of definition.parameters ?? []) {
        if (p.historyKey && persistable[p.name]) await pushHistory(p.historyKey, persistable[p.name]);
      }
      if (options.saveStickyParams !== false && Object.keys(persistable).length) {
        await saveCommandParams(definition, persistable);
      }
      if (!res.sideEffectOnly && options.recordHistory !== false) {
        res = {
          ...res,
          history: {
            input: definition.kind === "generate" ? undefined : currentInput,
            params: persistable,
            stepIds,
          },
        };
      }
    }
  } catch {
    // When privacy settings are unavailable, deliver without persisting.
  }

  try {
    await recordCommandUsage(definition.id);
  } catch {
    // Non-fatal: usage tracking should never break command execution
  }

  if ((definition.kind === "transform" || definition.kind === "generate") && options.recordLastOperation !== false) {
    try {
      await saveLastOperation(definition, persistable);
    } catch {
      // Non-fatal: never break execution if saving last operation fails
    }
  }

  return res;
}

async function recordDelivery(command: CommandDefinition, result: ExecutionResult, output: string) {
  const history = result.history;
  if (!history) return;
  try {
    if (!getRecordOutputHistory()) return;
    const entry = buildOutputHistoryEntry({
      ...history,
      commandId: command.id,
      commandTitle: command.title,
      kind: command.kind,
      output,
      sensitiveIds: await getPrivateIds(),
      stepCount: history.isPipeline ? history.stepIds?.length : undefined,
      message: result.message,
    });
    if (entry) await recordOutputHistoryEntry(entry);
  } catch {
    // The destination already received the result. Never retry a delivery.
  }
}

export const DELIVERY_HUD_OPTIONS = {
  clearRootSearch: true,
  popToRootType: PopToRootType.Immediate,
} as const;

export async function showDeliveryHUD(title: string): Promise<void> {
  await showHUD(title, DELIVERY_HUD_OPTIONS);
}

export async function deliverResult(
  command: CommandDefinition,
  result: ExecutionResult,
  mode: DeliveryMode,
  options: DeliveryOptions = {},
): Promise<void> {
  const useHUD = options.useHUD !== false;

  if (result.sideEffectOnly) {
    const message = formatDeliveryMessage(result.message ?? command.title, result.warning);
    if (useHUD) {
      await showDeliveryHUD(message);
    } else {
      await showToast({
        style: result.warning ? Toast.Style.Failure : Toast.Style.Success,
        title: command.title,
        message,
      });
    }
    return;
  }

  if (mode === "copy" || result.copyOnly) {
    const content = result.copyOnly ? (result.clipboardText ?? result.output) : result.output;
    await Clipboard.copy(content);
    await recordDelivery(command, result, content);
    const copyMessage =
      mode === "copy" && !result.copyOnly && result.clipboardText !== undefined
        ? `Copied remaining lines: ${command.title}`
        : (result.message ?? `Copied: ${command.title}`);
    await showDeliveryHUD(formatDeliveryMessage(copyMessage, result.warning));
    return;
  }

  await Clipboard.paste(result.output);
  let warning = result.warning;
  if (result.clipboardText !== undefined) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    try {
      await Clipboard.copy(result.clipboardText);
    } catch {
      warning = "Pasted, but could not restore cut lines to the clipboard";
    }
  }
  await recordDelivery(command, result, result.output);
  await showDeliveryHUD(formatDeliveryMessage(result.message ?? `Pasted: ${command.title}`, warning));
}

export async function runNoViewCommand(command: CommandDefinition): Promise<void> {
  try {
    const { input, clipboard } = commandNeedsInput(command)
      ? await readInputAndClipboard()
      : { input: "", clipboard: "" };

    const res = await executeCommandDefinition(command, {}, input, clipboard, { saveStickyParams: false });
    await deliverResult(command, res, "paste", { useHUD: true });
  } catch (err) {
    await showFailureToast(err, { title: `Failed: ${command.title}` });
  }
}
