import { Action, ActionPanel, Detail, Form, Icon, Keyboard, List, Toast, showToast, useNavigation } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useCallback, useEffect, useState } from "react";
import { pasteTextSlotCommand, setTextSlotCommand, spreadPasteCommand } from "../lib/registry/slots";
import { getSafeFence } from "../lib/text";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { OptionListView } from "./OptionListView";
import { ResultView } from "./ResultView";
import { deliverResult, executeCommandDefinition, readInputAndClipboard } from "./executor";
import { getDirectCommandAction } from "./settings";
import { MAX_SLOT_ID, MIN_SLOT_ID, getTextSlot, setTextSlot } from "./storage";

const SLOT_IDS = Array.from({ length: MAX_SLOT_ID - MIN_SLOT_ID + 1 }, (_, i) => MIN_SLOT_ID + i);

function formatStats(text: string): string {
  if (!text) {
    return "Empty";
  }
  const lines = text.split(/\r?\n/).length;
  return `${lines} ${lines === 1 ? "line" : "lines"} · ${text.length.toLocaleString("en-US")} chars`;
}

function formatSubtitle(text: string): string {
  if (!text) {
    return "Empty";
  }
  const first = text.split(/\r?\n/, 1)[0]?.trim() ?? "";
  return first.length > 48 ? `${first.slice(0, 48)}…` : first || "(whitespace)";
}

interface TextSlotsViewProps {
  initialInput?: string;
}

export function TextSlotsView({ initialInput }: TextSlotsViewProps) {
  const { push, pop } = useNavigation();
  const [slots, setSlots] = useState<Record<number, string>>({});
  const [inputText, setInputText] = useState<string>(initialInput ?? "");
  const [clipText, setClipText] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showPreview, setShowPreview] = useState<boolean>(true);

  const loadAll = useCallback(
    async (forceRefreshInput = false) => {
      setIsLoading(true);
      try {
        const [{ input, clipboard }, entries] = await Promise.all([
          readInputAndClipboard(),
          Promise.all(SLOT_IDS.map(async (id) => [id, await getTextSlot(id)] as const)),
        ]);
        const nextSlots: Record<number, string> = {};
        for (const [id, content] of entries) {
          nextSlots[id] = content;
        }
        setSlots(nextSlots);
        if (forceRefreshInput || initialInput === undefined) {
          setInputText(input);
        }
        setClipText(clipboard);
      } finally {
        setIsLoading(false);
      }
    },
    [initialInput],
  );

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function saveToSlot(slotId: number, content: string, message?: string) {
    try {
      await setTextSlot(slotId, content);
      setSlots((prev) => ({ ...prev, [slotId]: content }));
      await showToast({
        style: Toast.Style.Success,
        title: message ?? `Saved to Text Slot ${slotId}`,
      });
    } catch (err) {
      await showFailureToast(err, { title: `Failed to update Slot ${slotId}` });
    }
  }

  async function deliverSlot(slotId: number, mode: "paste" | "copy") {
    const content = slots[slotId] ?? "";
    if (!content) {
      await showFailureToast(`Text Slot ${slotId} is empty.`, { title: "Slot is Empty" });
      return;
    }
    try {
      const res: ExecutionResult = { output: content, message: `Text Slot ${slotId}` };
      await deliverResult(pasteTextSlotCommand, res, mode, { useHUD: true });
    } catch (err) {
      await showFailureToast(err, { title: `Failed to ${mode} Slot ${slotId}` });
    }
  }

  function openEditSlot(slotId: number) {
    push(
      <Form
        navigationTitle={`Edit Text Slot ${slotId}`}
        actions={
          <ActionPanel>
            <Action.SubmitForm
              title={`Save Slot ${slotId}`}
              icon={Icon.SaveDocument}
              onSubmit={async (values: { content: string }) => {
                await saveToSlot(slotId, values.content ?? "");
                pop();
              }}
            />
          </ActionPanel>
        }
      >
        <Form.TextArea
          id="content"
          title={`Slot ${slotId} Content`}
          defaultValue={slots[slotId] ?? ""}
          placeholder="Enter persistent text snippet..."
        />
      </Form>,
    );
  }

  function openViewSlot(slotId: number) {
    const content = slots[slotId] ?? "";
    push(
      <ResultView
        command={{ ...pasteTextSlotCommand, title: `Text Slot ${slotId}` }}
        result={{ output: content, message: formatStats(content) }}
      />,
    );
  }

  return (
    <List
      navigationTitle="Text Slots & Spread Paste"
      isLoading={isLoading}
      isShowingDetail={showPreview}
      searchBarPlaceholder="Filter text slots or spread paste..."
    >
      <List.Section title="Persistent Text Slots (1–5)">
        {SLOT_IDS.map((slotId) => {
          const content = slots[slotId] ?? "";
          const isEmpty = content.length === 0;
          const preview = content.length > 2000 ? `${content.slice(0, 2000)}…` : content;
          const fence = getSafeFence(preview);
          const markdown = isEmpty
            ? `### Text Slot ${slotId}\n\n_(empty — press ⌘S to save selection/clipboard or ⌘E to edit)_`
            : `### Text Slot ${slotId}\n\n_${formatStats(content)}_\n\n${fence}text\n${preview}\n${fence}`;

          return (
            <List.Item
              key={`slot-${slotId}`}
              id={`slot-${slotId}`}
              title={`Slot ${slotId}`}
              subtitle={showPreview ? undefined : formatSubtitle(content)}
              icon={isEmpty ? Icon.Circle : Icon.Tray}
              accessories={showPreview ? undefined : [{ text: isEmpty ? "Empty" : formatStats(content) }]}
              detail={showPreview ? <List.Item.Detail markdown={markdown} /> : undefined}
              actions={
                <ActionPanel>
                  {isEmpty ? (
                    <>
                      <Action
                        title="Save Selection / Clipboard to Slot"
                        icon={Icon.SaveDocument}
                        shortcut={Keyboard.Shortcut.Common.Save}
                        onAction={() => void saveToSlot(slotId, inputText || clipText)}
                      />
                      <Action
                        title="Edit Slot Content"
                        icon={Icon.Pencil}
                        shortcut={Keyboard.Shortcut.Common.Edit}
                        onAction={() => openEditSlot(slotId)}
                      />
                    </>
                  ) : (
                    <>
                      <Action
                        title="Paste Slot"
                        icon={Icon.Document}
                        onAction={() => void deliverSlot(slotId, "paste")}
                      />
                      <Action
                        title="Copy Slot to Clipboard"
                        icon={Icon.Clipboard}
                        shortcut={Keyboard.Shortcut.Common.Copy}
                        onAction={() => void deliverSlot(slotId, "copy")}
                      />
                      <Action
                        title="View Full Slot"
                        icon={Icon.Eye}
                        shortcut={{
                          macOS: { modifiers: ["cmd"], key: "return" },
                          Windows: { modifiers: ["ctrl"], key: "return" },
                        }}
                        onAction={() => openViewSlot(slotId)}
                      />
                      <Action
                        title="Save Selection / Clipboard to Slot"
                        icon={Icon.SaveDocument}
                        shortcut={Keyboard.Shortcut.Common.Save}
                        onAction={() => void saveToSlot(slotId, inputText || clipText)}
                      />
                      <Action
                        title="Edit Slot Content"
                        icon={Icon.Pencil}
                        shortcut={Keyboard.Shortcut.Common.Edit}
                        onAction={() => openEditSlot(slotId)}
                      />
                      <Action
                        title="Clear Slot"
                        icon={Icon.Trash}
                        style={Action.Style.Destructive}
                        shortcut={Keyboard.Shortcut.Common.Remove}
                        onAction={() => void saveToSlot(slotId, "", `Cleared Text Slot ${slotId}`)}
                      />
                    </>
                  )}
                  <Action
                    title={showPreview ? "Hide Preview" : "Show Preview"}
                    icon={Icon.Sidebar}
                    shortcut={{
                      macOS: { modifiers: ["cmd", "shift"], key: "p" },
                      Windows: { modifiers: ["ctrl", "shift"], key: "p" },
                    }}
                    onAction={() => setShowPreview((prev) => !prev)}
                  />
                  <Action
                    title="Refresh Slots & Selection"
                    icon={Icon.ArrowClockwise}
                    shortcut={Keyboard.Shortcut.Common.Refresh}
                    onAction={() => void loadAll(true)}
                  />
                </ActionPanel>
              }
            />
          );
        })}
      </List.Section>
      <List.Section title="Clipboard Tools">
        <List.Item
          id="spread-paste"
          title="Spread Paste from Clipboard"
          subtitle={showPreview ? undefined : "Replace lines with clipboard lines"}
          icon={Icon.Clipboard}
          detail={
            showPreview ? (
              <List.Item.Detail
                markdown={`### Spread Paste from Clipboard\n\nReplaces lines in your selection with lines from your clipboard (once or repeating).`}
              />
            ) : undefined
          }
          actions={
            <ActionPanel>
              <Action
                title="Open Spread Paste"
                icon={Icon.List}
                onAction={() =>
                  push(
                    <OptionListView command={spreadPasteCommand} initialInput={inputText} clipboardText={clipText} />,
                  )
                }
              />
            </ActionPanel>
          }
        />
      </List.Section>
    </List>
  );
}

interface TextSlotsDirectCommandProps {
  command: CommandDefinition;
  inlineArguments?: Partial<Record<string, string>>;
}

export function TextSlotsDirectCommand({ command, inlineArguments }: TextSlotsDirectCommandProps) {
  const hasSlotArg = Boolean(inlineArguments?.slot && inlineArguments.slot.trim() !== "");
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "manager"; input: string }
    | { status: "result"; result: ExecutionResult; input: string }
    | { status: "done"; message: string }
    | { status: "error"; message: string }
  >({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { input, clipboard } = await readInputAndClipboard();
      if (cancelled) {
        return;
      }
      if (!hasSlotArg) {
        setState({ status: "manager", input });
        return;
      }
      try {
        const params: Record<string, string> = {
          slot: inlineArguments?.slot ?? "1",
          ...(inlineArguments?.content !== undefined ? { content: inlineArguments.content } : {}),
        };
        const res = await executeCommandDefinition(command, params, input, clipboard);
        if (cancelled) {
          return;
        }
        const action = getDirectCommandAction();
        if (res.sideEffectOnly) {
          await deliverResult(command, res, "paste", { useHUD: true });
          if (!cancelled) {
            setState({ status: "done", message: res.message ?? command.title });
          }
        } else if (action === "paste" && !res.warning) {
          await deliverResult(command, res, "paste", { useHUD: true });
          if (!cancelled) {
            setState({ status: "done", message: res.message ?? `Pasted: ${command.title}` });
          }
        } else {
          setState({ status: "result", result: res, input });
        }
      } catch (err) {
        if (!cancelled) {
          setState({ status: "error", message: err instanceof Error ? err.message : String(err) });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [command, hasSlotArg, inlineArguments?.slot, inlineArguments?.content]);

  if (state.status === "loading") {
    return <Detail isLoading markdown={`Loading **${command.title}**...`} />;
  }
  if (state.status === "manager") {
    return <TextSlotsView initialInput={state.input} />;
  }
  if (state.status === "error") {
    return <Detail markdown={`### Error running ${command.title}\n\n${state.message}`} />;
  }
  if (state.status === "done") {
    return <Detail markdown={`### ${command.title}\n\n${state.message}`} />;
  }
  return (
    <ResultView
      command={command === setTextSlotCommand ? setTextSlotCommand : pasteTextSlotCommand}
      result={state.result}
      input={undefined}
    />
  );
}
