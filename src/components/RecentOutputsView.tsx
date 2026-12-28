import {
  pasteShortcut,
  repeatLastShortcut,
  toggleDiffShortcut,
  togglePreviewShortcut,
  useAsInputShortcut,
  viewShortcut,
} from "./shortcuts";
import {
  Action,
  ActionPanel,
  Alert,
  Clipboard,
  Icon,
  Keyboard,
  LaunchType,
  List,
  Toast,
  confirmAlert,
  launchCommand,
  showToast,
  useNavigation,
} from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useCallback, useEffect, useState } from "react";
import { formatUnifiedDiff } from "../lib/diff";
import { COMMAND_ICONS } from "../lib/icons";
import { OutputHistoryEntry, formatRelativeTimestamp } from "../lib/outputHistory";
import { formatLineCharStats } from "../lib/preview";
import { getSafeFence } from "../lib/text";
import { CommandDefinition } from "../lib/types";
import { RepeatLastView } from "./RepeatLastView";
import { ResultView } from "./ResultView";
import { showDeliveryHUD } from "./executor";
import { clearOutputHistory, deleteOutputHistoryEntry, getOutputHistory } from "./storage";

const MAX_PREVIEW_OUTPUT_CHARS = 2000;
const MAX_SUBTITLE_CHARS = 56;

interface RecentOutputsViewProps {
  onUseAsInput?: (text: string) => void | boolean | Promise<void | boolean>;
}

function toSyntheticCommand(entry: OutputHistoryEntry): CommandDefinition {
  return {
    id: entry.commandId,
    title: entry.commandTitle,
    category: "Format",
    kind: "transform",
    execute: () => ({ output: entry.output }),
  };
}

function formatEntrySubtitle(output: string): string {
  const firstLine = output.split(/\r?\n/, 1)[0] ?? "";
  const clipped = firstLine.length > MAX_SUBTITLE_CHARS ? `${firstLine.slice(0, MAX_SUBTITLE_CHARS)}…` : firstLine;
  return clipped || "(empty)";
}

function formatSavedParamsLine(params?: Record<string, string>): string {
  if (!params) {
    return "";
  }
  const entries = Object.entries(params).filter(([, v]) => v !== "");
  if (entries.length === 0) {
    return "";
  }
  return entries.map(([k, v]) => `${k}: \`${v.replace(/\r?\n/g, "↵")}\``).join(", ");
}

function buildEntryMarkdown(entry: OutputHistoryEntry, showDiff: boolean): string {
  const relative = formatRelativeTimestamp(entry.timestamp);
  const stats = formatLineCharStats(entry.output);
  const metaParts = [relative, stats];
  if (entry.isPipeline && entry.stepCount !== undefined) {
    metaParts.push(`${entry.stepCount} ${entry.stepCount === 1 ? "step" : "steps"}`);
  }
  const paramsLine = formatSavedParamsLine(entry.params);
  const lines = [
    `### ${entry.commandTitle}`,
    `_${metaParts.join(" · ")}_`,
    paramsLine ? `**Parameters:** ${paramsLine}` : "",
  ];

  if (showDiff && entry.input !== undefined) {
    const diff = formatUnifiedDiff(entry.input, entry.output);
    if (!diff.changed) {
      lines.push("No changes — output matches original input.");
    } else {
      const fence = getSafeFence(diff.diff);
      lines.push(`**Diff:** +${diff.added} / -${diff.removed} lines`);
      lines.push(`${fence}diff\n${diff.diff}\n${fence}`);
    }
  } else {
    const isTruncated = entry.output.length > MAX_PREVIEW_OUTPUT_CHARS;
    const preview = isTruncated ? `${entry.output.slice(0, MAX_PREVIEW_OUTPUT_CHARS)}…` : entry.output;
    const fence = getSafeFence(preview);
    const note = isTruncated ? ` _(previewed first ${MAX_PREVIEW_OUTPUT_CHARS.toLocaleString("en-US")} chars)_` : "";
    lines.push(`**Output:**${note}\n${fence}text\n${preview || "(empty)"}\n${fence}`);
  }

  return lines.filter(Boolean).join("\n\n");
}

export function RecentOutputsView({ onUseAsInput }: RecentOutputsViewProps) {
  const { push, pop } = useNavigation();
  const [entries, setEntries] = useState<OutputHistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const [showDiff, setShowDiff] = useState<boolean>(false);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      setEntries(await getOutputHistory());
    } catch (err) {
      await showFailureToast(err, { title: "Failed to load output history" });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  async function handleUseAsInput(text: string, fromResultView: boolean): Promise<boolean> {
    if (onUseAsInput) {
      if (fromResultView) {
        pop();
      }
      const res = await onUseAsInput(text);
      return res !== false;
    }
    try {
      await launchCommand({
        name: "index",
        type: LaunchType.UserInitiated,
        context: { initialInput: text },
      });
      return true;
    } catch (err) {
      await showFailureToast(err, { title: "Failed to open Text Power Tools" });
      return false;
    }
  }

  async function handleDeliver(text: string, mode: "paste" | "copy", label: string) {
    try {
      if (mode === "paste") {
        await Clipboard.paste(text);
        await showDeliveryHUD(`Pasted ${label}`);
      } else {
        await Clipboard.copy(text);
        await showDeliveryHUD(`Copied ${label}`);
      }
    } catch (err) {
      await showFailureToast(err, { title: `Failed to ${mode}` });
    }
  }

  async function handleDeleteEntry(entry: OutputHistoryEntry) {
    try {
      setEntries(await deleteOutputHistoryEntry(entry.id));
      await showToast({ style: Toast.Style.Success, title: "Entry deleted" });
    } catch (err) {
      await showFailureToast(err, { title: "Failed to delete entry" });
    }
  }

  async function handleClearHistory() {
    const confirmed = await confirmAlert({
      title: "Clear all recent outputs?",
      message: "This permanently removes all saved output history entries.",
      primaryAction: { title: "Clear History", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) {
      return;
    }
    try {
      await clearOutputHistory();
      setEntries([]);
      await showToast({ style: Toast.Style.Success, title: "Output history cleared" });
    } catch (err) {
      await showFailureToast(err, { title: "Failed to clear output history" });
    }
  }

  return (
    <List
      navigationTitle="Recent Outputs"
      isLoading={isLoading}
      isShowingDetail={showPreview && entries.length > 0}
      searchBarPlaceholder="Search recent outputs..."
    >
      {entries.length === 0 ? (
        <List.EmptyView
          title="No Recent Outputs"
          description="Copy or paste a result to save it here. Private tools and their chains are excluded."
          icon={Icon.Clock}
          actions={
            <ActionPanel>
              <Action
                title="Repeat Last Operation"
                icon={Icon.Repeat}
                shortcut={repeatLastShortcut}
                onAction={() => push(<RepeatLastView />)}
              />
              <Action
                title="Refresh History"
                icon={Icon.ArrowClockwise}
                shortcut={Keyboard.Shortcut.Common.Refresh}
                onAction={() => void loadHistory()}
              />
            </ActionPanel>
          }
        />
      ) : (
        entries.map((entry) => {
          const icon = COMMAND_ICONS[entry.commandId]
            ? { source: COMMAND_ICONS[entry.commandId] }
            : entry.isPipeline
              ? Icon.Layers
              : Icon.Clock;
          const relative = formatRelativeTimestamp(entry.timestamp);
          const hasInput = entry.input !== undefined;

          return (
            <List.Item
              key={entry.id}
              id={entry.id}
              title={entry.commandTitle}
              subtitle={showPreview ? undefined : formatEntrySubtitle(entry.output)}
              icon={icon}
              accessories={showPreview ? undefined : [{ text: relative }]}
              keywords={[entry.commandTitle, entry.commandId, entry.output.slice(0, 120)]}
              detail={showPreview ? <List.Item.Detail markdown={buildEntryMarkdown(entry, showDiff)} /> : undefined}
              actions={
                <ActionPanel>
                  <Action
                    title="Paste Output"
                    shortcut={pasteShortcut}
                    icon={Icon.Document}
                    onAction={() => void handleDeliver(entry.output, "paste", entry.commandTitle)}
                  />
                  <Action
                    title="Copy Output to Clipboard"
                    icon={Icon.Clipboard}
                    shortcut={Keyboard.Shortcut.Common.Copy}
                    onAction={() => void handleDeliver(entry.output, "copy", entry.commandTitle)}
                  />
                  <Action
                    title="View Full Result"
                    icon={Icon.Eye}
                    shortcut={viewShortcut}
                    onAction={() =>
                      push(
                        <ResultView
                          command={toSyntheticCommand(entry)}
                          result={{ output: entry.output, message: entry.message ?? relative }}
                          input={entry.input}
                          onUseAsInput={(text) => handleUseAsInput(text, true)}
                        />,
                      )
                    }
                  />
                  <Action
                    title="Use Output as Input"
                    icon={Icon.ArrowClockwise}
                    shortcut={useAsInputShortcut}
                    onAction={() => void handleUseAsInput(entry.output, false)}
                  />
                  {hasInput ? (
                    <ActionPanel.Section title="Original Input">
                      <Action
                        title={showDiff ? "Show Output Preview" : "Toggle Diff Preview"}
                        icon={Icon.Switch}
                        shortcut={toggleDiffShortcut}
                        onAction={() => setShowDiff((prev) => !prev)}
                      />
                      <Action
                        title="Paste Original Input"
                        icon={Icon.Undo}
                        onAction={() => void handleDeliver(entry.input ?? "", "paste", "original input")}
                      />
                      <Action
                        title="Copy Original Input"
                        icon={Icon.Clipboard}
                        onAction={() => void handleDeliver(entry.input ?? "", "copy", "original input")}
                      />
                      <Action
                        title="Use Original Input as Input"
                        icon={Icon.ArrowClockwise}
                        onAction={() => void handleUseAsInput(entry.input ?? "", false)}
                      />
                    </ActionPanel.Section>
                  ) : null}
                  <ActionPanel.Section title="Manage History">
                    <Action
                      title="Repeat Last Operation"
                      icon={Icon.Repeat}
                      shortcut={repeatLastShortcut}
                      onAction={() => push(<RepeatLastView />)}
                    />
                    <Action
                      title={showPreview ? "Hide Preview" : "Show Preview"}
                      icon={Icon.Sidebar}
                      shortcut={togglePreviewShortcut}
                      onAction={() => setShowPreview((prev) => !prev)}
                    />
                    <Action
                      title="Refresh History"
                      icon={Icon.ArrowClockwise}
                      shortcut={Keyboard.Shortcut.Common.Refresh}
                      onAction={() => void loadHistory()}
                    />
                    <Action
                      title="Delete Entry"
                      icon={Icon.Trash}
                      style={Action.Style.Destructive}
                      shortcut={Keyboard.Shortcut.Common.Remove}
                      onAction={() => void handleDeleteEntry(entry)}
                    />
                    <Action
                      title="Clear Output History"
                      icon={Icon.Trash}
                      style={Action.Style.Destructive}
                      onAction={() => void handleClearHistory()}
                    />
                  </ActionPanel.Section>
                </ActionPanel>
              }
            />
          );
        })
      )}
    </List>
  );
}
