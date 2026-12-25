import {
  Action,
  ActionPanel,
  Clipboard,
  Form,
  Icon,
  List,
  Toast,
  getSelectedText,
  showHUD,
  showToast,
  useNavigation,
} from "@raycast/api";
import { useEffect, useMemo, useState } from "react";
import { ALL_COMMANDS, getCommandsByCategories } from "../lib/commands";
import { CATEGORY_LABELS, CommandCategoryId, CommandDefinition, ExecutionResult } from "../lib/types";
import { ParameterForm } from "./ParameterForm";
import { ResultView } from "./ResultView";
import { getTransformSettings } from "./settings";
import { clearHistory, getAllTextSlots, getTextSlot, setTextSlot } from "./storage";

type InputSource = "selection" | "clipboard" | "custom";

interface CommandBrowserProps {
  categories?: CommandCategoryId[];
  navigationTitle?: string;
}

function stripCategoryPrefix(title: string, category: CommandCategoryId): string {
  const rules: Partial<Record<CommandCategoryId, RegExp[]>> = {
    FilterLines: [/^Filter lines\s+/i],
    SeparateWords: [/^Separate words with\s+/i],
    Trim: [/^Trim whitespace from\s+/i],
    FormatContentAsTable: [/^Format content as table separated by\s+/i],
    ChangeLetters: [/^Change case to\s+/i],
    Sort: [/^Sort lines\s+/i],
    GenerateFakeData: [/^Generate\s+/i],
    InsertFacts: [/^Insert\s+/i],
    InsertNumbers: [/^Insert\s+/i],
    InsertLineNumbers: [/^Insert\s+/i],
    InsertSeries: [/^Insert\s+/i],
    Paste: [/^Spread paste\s+/i],
    Converter: [/^Convert\s+/i],
  };

  const patterns = rules[category];
  if (!patterns) {
    return title;
  }

  for (const pattern of patterns) {
    if (pattern.test(title)) {
      const stripped = title.replace(pattern, "").trim();
      if (!stripped) {
        return title;
      }
      // Preserve intentional casing in Change Case titles (camelCase, snake_case, sWAP cASE, etc.)
      if (category === "ChangeLetters") {
        return stripped;
      }
      return stripped.charAt(0).toUpperCase() + stripped.slice(1);
    }
  }

  return title;
}

function getCategoryIcon(category: CommandCategoryId): Icon {
  switch (category) {
    case "FilterLines":
      return Icon.Filter;
    case "ExtractInfo":
      return Icon.MagnifyingGlass;
    case "Pad":
    case "SeparateWords":
    case "Trim":
      return Icon.TextCursor;
    case "FormatContentAsTable":
      return Icon.AppWindowGrid3x3;
    case "ChangeLetters":
      return Icon.Text;
    case "Join":
      return Icon.Link;
    case "Sort":
      return Icon.ArrowUpCircle;
    case "GenerateFakeData":
      return Icon.Wand;
    case "InsertFacts":
      return Icon.Calendar;
    case "InsertNumbers":
    case "InsertLineNumbers":
      return Icon.Hashtag;
    case "InsertSeries":
      return Icon.List;
    case "Paste":
      return Icon.Clipboard;
    case "TextSlot":
      return Icon.Tray;
    case "Converter":
    case "IncreaseDecrease":
      return Icon.Switch;
    case "Encoder":
      return Icon.Code;
    case "Selection":
      return Icon.CopyClipboard;
    case "Remove":
      return Icon.Trash;
  }
}

export function CommandBrowser({ categories, navigationTitle }: CommandBrowserProps) {
  const { push } = useNavigation();
  const [source, setSource] = useState<InputSource>("selection");
  const [inputText, setInputText] = useState<string>("");
  const [clipboardText, setClipboardText] = useState<string>("");
  const [customText, setCustomText] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [showPreview, setShowPreview] = useState<boolean>(false);
  const [slots, setSlots] = useState<Record<number, string>>({});

  const commands = useMemo(
    () => (categories && categories.length > 0 ? getCommandsByCategories(categories) : ALL_COMMANDS),
    [categories],
  );

  const grouped = useMemo(() => {
    const map = new Map<CommandCategoryId, CommandDefinition[]>();
    for (const cmd of commands) {
      const list = map.get(cmd.category) ?? [];
      list.push(cmd);
      map.set(cmd.category, list);
    }
    return Array.from(map.entries());
  }, [commands]);

  async function refreshInput(nextSource: InputSource) {
    setIsLoading(true);
    try {
      const clip = (await Clipboard.readText()) ?? "";
      setClipboardText(clip);

      if (nextSource === "custom") {
        setInputText(customText);
      } else if (nextSource === "clipboard") {
        setInputText(clip);
      } else {
        try {
          const selected = await getSelectedText();
          setInputText(selected || clip);
        } catch {
          setInputText(clip);
        }
      }
      const loadedSlots = await getAllTextSlots();
      setSlots(loadedSlots);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void refreshInput(source);
  }, [source]);

  async function executeCommand(
    cmd: CommandDefinition,
    params: Record<string, string>,
    inputOverride?: string,
  ): Promise<ExecutionResult | null> {
    const settings = getTransformSettings();
    const effectiveInput = inputOverride ?? (source === "custom" ? customText : inputText);

    if (cmd.kind === "clearHistory" && cmd.historyKey) {
      await clearHistory(cmd.historyKey);
      await showToast({ style: Toast.Style.Success, title: "History cleared", message: cmd.title });
      return { output: "", message: "History cleared." };
    }

    if (cmd.kind === "setSlot") {
      const slotId = Number.parseInt(params.slot || String(cmd.slotId ?? 1), 10) || 1;
      const content = params.content || effectiveInput;
      await setTextSlot(slotId, content);
      setSlots((prev) => ({ ...prev, [slotId]: content }));
      await showToast({
        style: Toast.Style.Success,
        title: `Saved to Text Slot ${slotId}`,
        message: content.slice(0, 60) || "(empty)",
      });
      return { output: content, message: `Saved to text slot ${slotId}.` };
    }

    if (cmd.kind === "pasteSlot") {
      const slotId = Number.parseInt(params.slot || String(cmd.slotId ?? 1), 10) || 1;
      const content = await getTextSlot(slotId);
      if (!content) {
        await showToast({ style: Toast.Style.Failure, title: `Text Slot ${slotId} is empty` });
        return null;
      }
      return { output: content, message: `Text Slot ${slotId}` };
    }

    const result = cmd.execute({
      input: effectiveInput,
      clipboard: clipboardText,
      params,
      settings,
    });

    if (result.clipboardText !== undefined) {
      await Clipboard.copy(result.clipboardText);
    }

    return result;
  }

  function handleUseAsInput(text: string) {
    setCustomText(text);
    setInputText(text);
    setSource("custom");
  }

  async function runDirect(cmd: CommandDefinition, mode: "detail" | "paste" | "copy") {
    try {
      const res = await executeCommand(cmd, {});
      if (!res) {
        return;
      }
      if (cmd.kind === "clearHistory" || cmd.kind === "setSlot") {
        return;
      }
      if (mode === "paste") {
        await Clipboard.paste(res.output);
        await showHUD(res.message ?? `Pasted: ${cmd.title}`);
      } else if (mode === "copy") {
        await Clipboard.copy(res.output);
        await showHUD(res.message ?? `Copied: ${cmd.title}`);
      } else {
        push(
          <ResultView
            command={cmd}
            result={res}
            input={cmd.kind === "generate" ? undefined : source === "custom" ? customText : inputText}
            onUseAsInput={handleUseAsInput}
          />,
        );
      }
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Command failed",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  function openCustomInputEditor() {
    push(
      <Form
        navigationTitle="Custom Input Text"
        actions={
          <ActionPanel>
            <Action.SubmitForm
              title="Use This Input"
              onSubmit={(values: { text: string }) => {
                handleUseAsInput(values.text ?? "");
              }}
            />
          </ActionPanel>
        }
      >
        <Form.TextArea id="text" title="Input Text" defaultValue={source === "custom" ? customText : inputText} />
      </Form>,
    );
  }

  function buildPreviewMarkdown(cmd: CommandDefinition): string {
    const hasParams = (cmd.parameters?.length ?? 0) > 0;
    const slotPreview = cmd.slotId ? slots[cmd.slotId] : undefined;
    const inputPreview = inputText.length > 400 ? `${inputText.slice(0, 400)}…` : inputText;

    const lines = [
      `### ${cmd.title}`,
      `\`${cmd.id}\``,
      cmd.note ? `> ${cmd.note}` : "",
      hasParams
        ? `**Parameters:** ${cmd.parameters!.map((p) => `\`${p.label}\``).join(", ")}`
        : "**Parameters:** None (runs immediately)",
    ];

    if (cmd.slotId !== undefined) {
      lines.push(`**Slot ${cmd.slotId} Content:**\n\`\`\`text\n${slotPreview || "(empty)"}\n\`\`\``);
    } else if (cmd.kind === "transform" && !hasParams) {
      try {
        const res = cmd.execute({
          input: inputText,
          clipboard: clipboardText,
          params: {},
          settings: getTransformSettings(),
        });
        const outPreview = res.output.length > 600 ? `${res.output.slice(0, 600)}…` : res.output;
        lines.push(`**Preview Output:**\n\`\`\`text\n${outPreview || "(empty)"}\n\`\`\``);
      } catch (err) {
        lines.push(`**Preview Error:** ${err instanceof Error ? err.message : String(err)}`);
      }
    } else if (cmd.kind === "transform") {
      lines.push(`**Current Input:**\n\`\`\`text\n${inputPreview || "(empty)"}\n\`\`\``);
    }

    return lines.filter(Boolean).join("\n\n");
  }

  return (
    <List
      isLoading={isLoading}
      isShowingDetail={showPreview}
      navigationTitle={navigationTitle ?? "Text Power Tools"}
      searchBarPlaceholder={`Search ${commands.length} commands...`}
      searchBarAccessory={
        <List.Dropdown tooltip="Input Source" value={source} onChange={(val) => setSource(val as InputSource)}>
          <List.Dropdown.Item title="Selected Text (fallback: Clipboard)" value="selection" icon={Icon.TextSelection} />
          <List.Dropdown.Item title="Clipboard" value="clipboard" icon={Icon.Clipboard} />
          <List.Dropdown.Item title="Custom Input" value="custom" icon={Icon.Pencil} />
        </List.Dropdown>
      }
    >
      {grouped.map(([categoryId, cmds]) => (
        <List.Section key={categoryId} title={CATEGORY_LABELS[categoryId]} subtitle={`${cmds.length}`}>
          {cmds.map((cmd) => {
            const hasParams = (cmd.parameters?.length ?? 0) > 0;
            const accessories: List.Item.Accessory[] = [];
            if (cmd.slotId && cmd.kind === "pasteSlot" && slots[cmd.slotId]) {
              accessories.push({ text: slots[cmd.slotId].slice(0, 24) });
            } else if (hasParams) {
              accessories.push({ tag: "Params" });
            }
            if (cmd.kind === "generate") {
              accessories.push({ tag: "Insert" });
            }

            return (
              <List.Item
                key={cmd.id}
                title={stripCategoryPrefix(cmd.title, cmd.category)}
                subtitle={showPreview ? undefined : cmd.id.replace("textPowerTools.", "")}
                icon={getCategoryIcon(cmd.category)}
                keywords={[...(cmd.keywords ?? []), cmd.title, cmd.id, CATEGORY_LABELS[cmd.category]]}
                accessories={showPreview ? undefined : accessories}
                detail={showPreview ? <List.Item.Detail markdown={buildPreviewMarkdown(cmd)} /> : undefined}
                actions={
                  <ActionPanel>
                    {hasParams ? (
                      <Action
                        title="Configure & Run"
                        icon={Icon.Play}
                        onAction={() =>
                          push(
                            <ParameterForm
                              command={cmd}
                              initialInput={source === "custom" ? customText : inputText}
                              onExecute={(params, override) => executeCommand(cmd, params, override)}
                              onUseAsInput={handleUseAsInput}
                            />,
                          )
                        }
                      />
                    ) : (
                      <>
                        <Action
                          title="Paste Result"
                          icon={Icon.Document}
                          onAction={() => void runDirect(cmd, "paste")}
                        />
                        <Action title="View Result" icon={Icon.Eye} onAction={() => void runDirect(cmd, "detail")} />
                        <Action
                          title="Copy Result to Clipboard"
                          icon={Icon.Clipboard}
                          shortcut={{ modifiers: ["cmd", "shift"], key: "c" }}
                          onAction={() => void runDirect(cmd, "copy")}
                        />
                      </>
                    )}
                    <Action
                      title={showPreview ? "Hide Preview" : "Show Preview"}
                      icon={Icon.Sidebar}
                      shortcut={{ modifiers: ["cmd"], key: "p" }}
                      onAction={() => setShowPreview((prev) => !prev)}
                    />
                    <Action
                      title="Edit Custom Input"
                      icon={Icon.Pencil}
                      shortcut={{ modifiers: ["cmd"], key: "e" }}
                      onAction={openCustomInputEditor}
                    />
                    <Action
                      title="Refresh Input"
                      icon={Icon.ArrowClockwise}
                      shortcut={{ modifiers: ["cmd"], key: "r" }}
                      onAction={() => void refreshInput(source)}
                    />
                    <Action.CopyToClipboard
                      title="Copy Command ID"
                      content={cmd.id}
                      shortcut={{ modifiers: ["cmd", "opt"], key: "c" }}
                    />
                  </ActionPanel>
                }
              />
            );
          })}
        </List.Section>
      ))}
    </List>
  );
}
