import { Action, ActionPanel, Detail, Form, Grid, Icon, Keyboard, List, useNavigation } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ALL_COMMANDS, getCommandsByCategories } from "../lib/commands";
import { runDefinition } from "../lib/execute";
import { COMMAND_ICONS } from "../lib/icons";
import { PipelineStep } from "../lib/pipelines";
import { getSafeFence } from "../lib/text";
import { CATEGORY_LABELS, CommandCategoryId, CommandDefinition } from "../lib/types";
import { CommandUsageMap, rankRecentCommands } from "../lib/usage";
import { ConvertCaseView } from "./ConvertCaseView";
import { OptionListView } from "./OptionListView";
import { ParameterForm } from "./ParameterForm";
import { RegexTesterView } from "./RegexTesterView";
import { ResultView } from "./ResultView";
import { TextSlotsView } from "./TextSlotsView";
import { deliverResult, executeCommandDefinition, readInputAndClipboard } from "./executor";
import { getBrowserLayout, getGridColumns, getTransformSettings } from "./settings";
import { clearCommandUsage, getCommandUsage, getFavoriteCommands, toggleFavoriteCommand } from "./storage";

type InputSource = "selection" | "clipboard" | "custom";

const MAX_PREVIEW_INPUT_CHARS = 2000;

interface CommandBrowserProps {
  categories?: CommandCategoryId[];
  initialInput?: string;
}

function getCategoryIcon(category: CommandCategoryId): Icon {
  switch (category) {
    case "Count":
      return Icon.BarChart;
    case "Sort":
      return Icon.ArrowUpCircle;
    case "ChangeCase":
      return Icon.Text;
    case "PrettifyMinify":
      return Icon.CodeBlock;
    case "Sanitize":
      return Icon.Trash;
    case "Extract":
      return Icon.MagnifyingGlass;
    case "Filter":
      return Icon.Filter;
    case "Convert":
      return Icon.Switch;
    case "Format":
      return Icon.AppWindowGrid3x3;
    case "JoinSplit":
      return Icon.Link;
    case "EncodeDecode":
      return Icon.Code;
    case "Generate":
      return Icon.Wand;
    case "TextSlots":
      return Icon.Tray;
  }
}

function isOptionListCommand(cmd: CommandDefinition): boolean {
  return (
    cmd.customView === "optionList" &&
    Boolean(cmd.parameters?.some((p) => p.type === "select" && (p.options?.length ?? 0) > 0))
  );
}

function getPrimarySelectOptionCount(cmd: CommandDefinition): number {
  const primary = cmd.parameters?.find((p) => p.type === "select" && (p.options?.length ?? 0) > 0);
  return primary?.options?.length ?? 0;
}

function buildPreviewMarkdown(cmd: CommandDefinition, effectiveInput: string, clipboardText: string): string {
  const hasParams = (cmd.parameters?.length ?? 0) > 0;
  const isInputTruncated = effectiveInput.length > MAX_PREVIEW_INPUT_CHARS;
  const truncatedInput = isInputTruncated ? effectiveInput.slice(0, MAX_PREVIEW_INPUT_CHARS) : effectiveInput;
  const inputPreview = effectiveInput.length > 400 ? `${effectiveInput.slice(0, 400)}…` : effectiveInput;

  const lines = [
    `### ${cmd.title}`,
    `\`${cmd.id}\``,
    hasParams
      ? `**Parameters:** ${cmd.parameters!.map((p) => `\`${p.label}\``).join(", ")}`
      : "**Parameters:** None (runs immediately)",
  ];

  if (cmd.kind === "transform" && !hasParams) {
    try {
      const res = runDefinition(cmd, {
        input: truncatedInput,
        clipboard: clipboardText,
        params: {},
        settings: getTransformSettings(),
      });
      const outPreview = res.output.length > 600 ? `${res.output.slice(0, 600)}…` : res.output;
      const truncationNote = isInputTruncated ? ` _(previewed first ${MAX_PREVIEW_INPUT_CHARS} chars)_` : "";
      const fence = getSafeFence(outPreview);
      lines.push(`**Preview Output:**${truncationNote}\n${fence}text\n${outPreview || "(empty)"}\n${fence}`);
    } catch (err) {
      lines.push(`**Preview Error:** ${err instanceof Error ? err.message : String(err)}`);
    }
  } else if (cmd.kind === "transform") {
    const fence = getSafeFence(inputPreview);
    lines.push(`**Current Input:**\n${fence}text\n${inputPreview || "(empty)"}\n${fence}`);
  }

  return lines.filter(Boolean).join("\n\n");
}

export function CommandBrowser({ categories, initialInput }: CommandBrowserProps) {
  const { push, pop } = useNavigation();
  const hasInitialInput = initialInput !== undefined;
  const [source, setSource] = useState<InputSource>(hasInitialInput ? "custom" : "selection");
  const [inputText, setInputText] = useState<string>(initialInput ?? "");
  const [clipboardText, setClipboardText] = useState<string>("");
  const [customText, setCustomText] = useState<string>(initialInput ?? "");
  const [isLoading, setIsLoading] = useState<boolean>(!hasInitialInput);
  const [usage, setUsage] = useState<CommandUsageMap>({});
  const [favorites, setFavorites] = useState<string[]>([]);
  const [chainSteps, setChainSteps] = useState<PipelineStep[]>([]);
  const [showListPreview, setShowListPreview] = useState<boolean>(false);
  const [selectedListId, setSelectedListId] = useState<string | null>(null);

  const browserLayout = getBrowserLayout();
  const gridColumns = getGridColumns();

  const lastExecutedStepRef = useRef<PipelineStep | null>(null);
  const isAllCommandsView = !categories || categories.length === 0;

  const commands = useMemo(
    () => (categories && categories.length > 0 ? getCommandsByCategories(categories) : ALL_COMMANDS),
    [categories],
  );

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const favoriteCommands = useMemo(() => {
    if (!isAllCommandsView || favorites.length === 0) {
      return [];
    }
    const byId = new Map(commands.map((cmd) => [cmd.id, cmd]));
    const pinned: CommandDefinition[] = [];
    for (const id of favorites) {
      const cmd = byId.get(id);
      if (cmd) {
        pinned.push(cmd);
      }
    }
    return pinned;
  }, [isAllCommandsView, commands, favorites]);

  const recentCommands = useMemo(
    () => (isAllCommandsView ? rankRecentCommands(commands, usage) : []),
    [isAllCommandsView, commands, usage],
  );

  const refreshUsage = useCallback(async () => {
    try {
      setUsage(await getCommandUsage());
    } catch {
      // Non-fatal
    }
  }, []);

  const refreshFavorites = useCallback(async () => {
    try {
      setFavorites(await getFavoriteCommands());
    } catch {
      // Non-fatal
    }
  }, []);

  useEffect(() => {
    void refreshFavorites();
    if (isAllCommandsView) {
      void refreshUsage();
    }
  }, [isAllCommandsView, refreshFavorites, refreshUsage]);

  const handleToggleFavorite = useCallback(async (commandId: string) => {
    try {
      setFavorites(await toggleFavoriteCommand(commandId));
    } catch (err) {
      await showFailureToast(err, { title: "Failed to update favorites" });
    }
  }, []);

  const customTextRef = useRef(customText);
  customTextRef.current = customText;
  const refreshSeqRef = useRef(0);

  const grouped = useMemo(() => {
    const map = new Map<CommandCategoryId, CommandDefinition[]>();
    for (const cmd of commands) {
      const list = map.get(cmd.category) ?? [];
      list.push(cmd);
      map.set(cmd.category, list);
    }
    return Array.from(map.entries());
  }, [commands]);

  const refreshInput = useCallback(async (nextSource: InputSource) => {
    const seq = ++refreshSeqRef.current;
    setIsLoading(true);
    try {
      const { input, clipboard } = await readInputAndClipboard({
        readSelection: nextSource === "selection",
      });
      if (seq !== refreshSeqRef.current) {
        return;
      }
      setClipboardText(clipboard);

      if (nextSource === "custom") {
        setInputText(customTextRef.current);
      } else if (nextSource === "clipboard") {
        setInputText(clipboard);
      } else {
        setInputText(input);
      }
    } finally {
      if (seq === refreshSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void refreshInput(source);
    return () => {
      refreshSeqRef.current += 1;
    };
  }, [source, refreshInput]);

  const effectiveInput = source === "custom" ? customText : inputText;

  function handleUseAsInput(text: string, step?: PipelineStep) {
    if (step) {
      setChainSteps((prev) => [...prev, step]);
    }
    setCustomText(text);
    setInputText(text);
    setSource("custom");
  }

  function handleManualInputChange(text: string) {
    setChainSteps([]);
    lastExecutedStepRef.current = null;
    setCustomText(text);
    setInputText(text);
    setSource("custom");
  }

  async function runDirect(cmd: CommandDefinition, mode: "detail" | "paste" | "copy") {
    try {
      const res = await executeCommandDefinition(cmd, {}, effectiveInput, clipboardText);
      const step: PipelineStep = { commandId: cmd.id, params: {} };
      lastExecutedStepRef.current = step;
      if (isAllCommandsView) {
        void refreshUsage();
      }
      if (res.sideEffectOnly) {
        await deliverResult(cmd, res, "copy", { useHUD: false });
        return;
      }
      if (mode === "paste" || mode === "copy") {
        await deliverResult(cmd, res, mode, { useHUD: true });
      } else {
        push(
          <ResultView
            command={cmd}
            result={res}
            input={cmd.kind === "generate" ? undefined : effectiveInput}
            chainSteps={[...chainSteps, step]}
            onUseAsInput={(text) => {
              handleUseAsInput(text, step);
              pop();
            }}
          />,
        );
      }
    } catch (err) {
      await showFailureToast(err, { title: "Command failed" });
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
                handleManualInputChange(values.text ?? "");
                pop();
              }}
            />
          </ActionPanel>
        }
      >
        <Form.TextArea
          id="text"
          title="Input Text"
          placeholder="Enter or paste text to transform..."
          defaultValue={effectiveInput}
        />
      </Form>,
    );
  }

  function openParameterForm(cmd: CommandDefinition) {
    push(
      <ParameterForm
        command={cmd}
        navigationTitle={cmd.title}
        initialInput={effectiveInput}
        onExecute={async (params, override) => {
          lastExecutedStepRef.current = { commandId: cmd.id, params: { ...params } };
          const res = await executeCommandDefinition(cmd, params, override ?? effectiveInput, clipboardText);
          if (isAllCommandsView) {
            void refreshUsage();
          }
          return res;
        }}
        onUseAsInput={(text) => {
          const step =
            lastExecutedStepRef.current?.commandId === cmd.id
              ? lastExecutedStepRef.current
              : { commandId: cmd.id, params: {} };
          handleUseAsInput(text, step);
          pop();
          pop();
        }}
      />,
    );
  }

  function openOptionList(cmd: CommandDefinition) {
    if (!isOptionListCommand(cmd)) {
      openParameterForm(cmd);
      return;
    }
    push(
      <OptionListView
        command={cmd}
        initialInput={effectiveInput}
        clipboardText={clipboardText}
        chainSteps={chainSteps}
        onExecuted={(params) => {
          lastExecutedStepRef.current = { commandId: cmd.id, params: params ? { ...params } : {} };
          if (isAllCommandsView) {
            void refreshUsage();
          }
        }}
        onUseAsInput={(text, params) => {
          const step: PipelineStep = {
            commandId: cmd.id,
            params: params
              ? { ...params }
              : lastExecutedStepRef.current?.commandId === cmd.id
                ? { ...lastExecutedStepRef.current.params }
                : {},
          };
          handleUseAsInput(text, step);
          pop();
        }}
      />,
    );
  }

  function openConvertCaseView(cmd: CommandDefinition) {
    push(
      <ConvertCaseView
        command={cmd}
        initialInput={effectiveInput}
        chainSteps={chainSteps}
        onExecuted={(params) => {
          lastExecutedStepRef.current = { commandId: cmd.id, params: params ? { ...params } : {} };
          if (isAllCommandsView) {
            void refreshUsage();
          }
        }}
        onUseAsInput={(text) => {
          const step =
            lastExecutedStepRef.current?.commandId === cmd.id
              ? { ...lastExecutedStepRef.current, params: { ...lastExecutedStepRef.current.params } }
              : { commandId: cmd.id, params: {} };
          handleUseAsInput(text, step);
          pop();
        }}
      />,
    );
  }

  function openTextSlotsView() {
    push(<TextSlotsView initialInput={effectiveInput} />);
  }

  function openRegexTesterView(cmd: CommandDefinition) {
    push(
      <RegexTesterView
        command={cmd}
        initialInput={effectiveInput}
        onExecuted={() => {
          if (isAllCommandsView) {
            void refreshUsage();
          }
        }}
        onUseAsInput={(text) => {
          handleUseAsInput(text);
          pop();
        }}
      />,
    );
  }

  function renderCommandActions(cmd: CommandDefinition, isListMode: boolean) {
    const hasParams = (cmd.parameters?.length ?? 0) > 0;
    const useOptionList = isOptionListCommand(cmd);
    const useConvertCaseView = cmd.customView === "convertCase";
    const useTextSlotsView = cmd.customView === "textSlots";
    const useRegexTesterView = cmd.customView === "regexTester";
    const isFavorite = favoriteSet.has(cmd.id);
    const optionListActionTitle = cmd.id === "textPowerTools.changeCase" ? "Select Target Case" : "Choose Option";

    return (
      <ActionPanel>
        {useTextSlotsView ? (
          <Action title="Open Text Slots Manager" icon={Icon.Tray} onAction={openTextSlotsView} />
        ) : useRegexTesterView ? (
          <Action title="Open Regex Tester" icon={Icon.MagnifyingGlass} onAction={() => openRegexTesterView(cmd)} />
        ) : useConvertCaseView ? (
          <>
            <Action title="Open Case Converter" icon={Icon.List} onAction={() => openConvertCaseView(cmd)} />
            <Action title="Configure in Form" icon={Icon.Gear} onAction={() => openParameterForm(cmd)} />
          </>
        ) : useOptionList ? (
          <>
            <Action title={optionListActionTitle} icon={Icon.List} onAction={() => openOptionList(cmd)} />
            <Action title="Configure in Form" icon={Icon.Gear} onAction={() => openParameterForm(cmd)} />
          </>
        ) : hasParams ? (
          <Action title="Configure & Run" icon={Icon.Play} onAction={() => openParameterForm(cmd)} />
        ) : (
          <>
            <Action title="Paste Result" icon={Icon.Document} onAction={() => void runDirect(cmd, "paste")} />
            <Action title="View Result" icon={Icon.Eye} onAction={() => void runDirect(cmd, "detail")} />
            <Action
              title="Copy Result to Clipboard"
              icon={Icon.Clipboard}
              shortcut={Keyboard.Shortcut.Common.Copy}
              onAction={() => void runDirect(cmd, "copy")}
            />
          </>
        )}
        <Action
          title={isFavorite ? "Unpin from Favorites" : "Pin to Favorites"}
          icon={isFavorite ? Icon.StarDisabled : Icon.Star}
          shortcut={{
            macOS: { modifiers: ["cmd", "shift"], key: "f" },
            Windows: { modifiers: ["ctrl", "shift"], key: "f" },
          }}
          onAction={() => void handleToggleFavorite(cmd.id)}
        />
        <Action
          title={isListMode ? (showListPreview ? "Hide Preview" : "Show Preview") : "Preview Command"}
          icon={Icon.Sidebar}
          shortcut={{
            macOS: { modifiers: ["cmd", "shift"], key: "p" },
            Windows: { modifiers: ["ctrl", "shift"], key: "p" },
          }}
          onAction={() => (isListMode ? setShowListPreview((prev) => !prev) : openPreview(cmd))}
        />
        <Action
          title="Edit Custom Input"
          icon={Icon.Pencil}
          shortcut={Keyboard.Shortcut.Common.Edit}
          onAction={openCustomInputEditor}
        />
        <Action
          title="Refresh Input"
          icon={Icon.ArrowClockwise}
          shortcut={Keyboard.Shortcut.Common.Refresh}
          onAction={() => {
            setChainSteps([]);
            lastExecutedStepRef.current = null;
            if (source === "custom") {
              setSource("selection");
            } else {
              void refreshInput(source);
            }
          }}
        />
        {recentCommands.length > 0 ? (
          <Action
            title="Clear Recently Used"
            icon={Icon.Trash}
            style={Action.Style.Destructive}
            onAction={async () => {
              await clearCommandUsage();
              setUsage({});
            }}
          />
        ) : null}
        <Action.CopyToClipboard title="Copy Command ID" content={cmd.id} shortcut={Keyboard.Shortcut.Common.CopyName} />
      </ActionPanel>
    );
  }

  function openPreview(cmd: CommandDefinition) {
    const hasParams = (cmd.parameters?.length ?? 0) > 0;
    const useOptionList = isOptionListCommand(cmd);
    const useConvertCaseView = cmd.customView === "convertCase";
    const useTextSlotsView = cmd.customView === "textSlots";
    const useRegexTesterView = cmd.customView === "regexTester";
    const optionListActionTitle = cmd.id === "textPowerTools.changeCase" ? "Select Target Case" : "Choose Option";
    push(
      <Detail
        navigationTitle={cmd.title}
        markdown={buildPreviewMarkdown(cmd, effectiveInput, clipboardText)}
        actions={
          <ActionPanel>
            {useTextSlotsView ? (
              <Action title="Open Text Slots Manager" icon={Icon.Tray} onAction={openTextSlotsView} />
            ) : useRegexTesterView ? (
              <Action title="Open Regex Tester" icon={Icon.MagnifyingGlass} onAction={() => openRegexTesterView(cmd)} />
            ) : useConvertCaseView ? (
              <>
                <Action title="Open Case Converter" icon={Icon.List} onAction={() => openConvertCaseView(cmd)} />
                <Action title="Configure in Form" icon={Icon.Gear} onAction={() => openParameterForm(cmd)} />
              </>
            ) : useOptionList ? (
              <>
                <Action title={optionListActionTitle} icon={Icon.List} onAction={() => openOptionList(cmd)} />
                <Action title="Configure in Form" icon={Icon.Gear} onAction={() => openParameterForm(cmd)} />
              </>
            ) : hasParams ? (
              <Action title="Configure & Run" icon={Icon.Play} onAction={() => openParameterForm(cmd)} />
            ) : (
              <>
                <Action title="Paste Result" icon={Icon.Document} onAction={() => void runDirect(cmd, "paste")} />
                <Action title="View Result" icon={Icon.Eye} onAction={() => void runDirect(cmd, "detail")} />
                <Action
                  title="Copy Result to Clipboard"
                  icon={Icon.Clipboard}
                  shortcut={Keyboard.Shortcut.Common.Copy}
                  onAction={() => void runDirect(cmd, "copy")}
                />
              </>
            )}
          </ActionPanel>
        }
      />,
    );
  }

  function getItemMeta(cmd: CommandDefinition, keyPrefix: string) {
    const hasParams = (cmd.parameters?.length ?? 0) > 0;
    const useOptionList = isOptionListCommand(cmd);
    const useConvertCaseView = cmd.customView === "convertCase";
    const useTextSlotsView = cmd.customView === "textSlots";
    const useRegexTesterView = cmd.customView === "regexTester";
    const isFavorite = favoriteSet.has(cmd.id);
    const optionCount = getPrimarySelectOptionCount(cmd);
    const baseSubtitle = useTextSlotsView
      ? "Slots 1–5"
      : useRegexTesterView
        ? "Live tester"
        : useConvertCaseView
          ? `${optionCount} cases`
          : useOptionList
            ? cmd.id === "textPowerTools.changeCase"
              ? `${optionCount} cases`
              : `${optionCount} options`
            : hasParams
              ? cmd.kind === "generate"
                ? "Insert · Params"
                : "Params"
              : cmd.kind === "generate"
                ? "Insert"
                : "Instant";
    const subtitle = isFavorite && !keyPrefix.startsWith("fav:") ? `★ ${baseSubtitle}` : baseSubtitle;
    return { hasParams, useOptionList, useConvertCaseView, useTextSlotsView, useRegexTesterView, subtitle };
  }

  function renderGridItem(cmd: CommandDefinition, keyPrefix = "") {
    const { hasParams, useOptionList, useConvertCaseView, useTextSlotsView, useRegexTesterView, subtitle } =
      getItemMeta(cmd, keyPrefix);
    const accessory: Grid.Item.Accessory = useTextSlotsView
      ? { icon: Icon.Tray, tooltip: "Opens text slots manager" }
      : useRegexTesterView
        ? { icon: Icon.MagnifyingGlass, tooltip: "Opens live regex tester" }
        : useConvertCaseView || useOptionList
          ? {
              icon: Icon.List,
              tooltip: useConvertCaseView ? "Opens case converter" : "Opens option list with live preview",
            }
          : hasParams
            ? { icon: Icon.Gear, tooltip: "Configurable parameters" }
            : cmd.kind === "generate"
              ? { icon: Icon.PlusCircle, tooltip: "Generates text" }
              : { icon: Icon.Bolt, tooltip: "Runs immediately" };

    return (
      <Grid.Item
        key={`${keyPrefix}${cmd.id}`}
        id={`${keyPrefix}${cmd.id}`}
        content={COMMAND_ICONS[cmd.id] ? { source: COMMAND_ICONS[cmd.id] } : getCategoryIcon(cmd.category)}
        title={cmd.title}
        subtitle={subtitle}
        accessory={accessory}
        keywords={[...(cmd.keywords ?? []), cmd.title, cmd.id, CATEGORY_LABELS[cmd.category]]}
        actions={renderCommandActions(cmd, false)}
      />
    );
  }

  function renderListItem(cmd: CommandDefinition, keyPrefix = "") {
    const { subtitle } = getItemMeta(cmd, keyPrefix);
    const itemId = `${keyPrefix}${cmd.id}`;
    return (
      <List.Item
        key={itemId}
        id={itemId}
        icon={COMMAND_ICONS[cmd.id] ? { source: COMMAND_ICONS[cmd.id] } : getCategoryIcon(cmd.category)}
        title={cmd.title}
        subtitle={showListPreview ? undefined : subtitle}
        keywords={[...(cmd.keywords ?? []), cmd.title, cmd.id, CATEGORY_LABELS[cmd.category]]}
        accessories={showListPreview ? undefined : [{ text: subtitle }]}
        detail={
          showListPreview && selectedListId === itemId ? (
            <List.Item.Detail markdown={buildPreviewMarkdown(cmd, effectiveInput, clipboardText)} />
          ) : undefined
        }
        actions={renderCommandActions(cmd, true)}
      />
    );
  }

  const onInputSourceChange = (val: string) => {
    setChainSteps([]);
    lastExecutedStepRef.current = null;
    setSource(val as InputSource);
  };

  if (browserLayout === "list") {
    return (
      <List
        isLoading={isLoading}
        isShowingDetail={showListPreview}
        onSelectionChange={(id) => setSelectedListId(id ?? null)}
        searchBarPlaceholder={`Search ${commands.length} commands...`}
        searchBarAccessory={
          <List.Dropdown tooltip="Input Source" value={source} onChange={onInputSourceChange}>
            <List.Dropdown.Item
              title="Selected Text (fallback: Clipboard)"
              value="selection"
              icon={Icon.TextSelection}
            />
            <List.Dropdown.Item title="Clipboard" value="clipboard" icon={Icon.Clipboard} />
            <List.Dropdown.Item title="Custom Input" value="custom" icon={Icon.Pencil} />
          </List.Dropdown>
        }
      >
        {favoriteCommands.length > 0 ? (
          <List.Section key="__fav__" title="Pinned Favorites" subtitle={`${favoriteCommands.length}`}>
            {favoriteCommands.map((cmd) => renderListItem(cmd, "fav:"))}
          </List.Section>
        ) : null}
        {recentCommands.length > 0 ? (
          <List.Section key="__recent__" title="Recently Used" subtitle={`${recentCommands.length}`}>
            {recentCommands.map((cmd) => renderListItem(cmd, "recent:"))}
          </List.Section>
        ) : null}
        {grouped.map(([categoryId, cmds]) => (
          <List.Section key={categoryId} title={CATEGORY_LABELS[categoryId]} subtitle={`${cmds.length}`}>
            {cmds.map((cmd) => renderListItem(cmd))}
          </List.Section>
        ))}
      </List>
    );
  }

  return (
    <Grid
      columns={gridColumns}
      aspectRatio="1"
      fit={Grid.Fit.Contain}
      inset={Grid.Inset.Small}
      isLoading={isLoading}
      searchBarPlaceholder={`Search ${commands.length} commands...`}
      searchBarAccessory={
        <Grid.Dropdown tooltip="Input Source" value={source} onChange={onInputSourceChange}>
          <Grid.Dropdown.Item title="Selected Text (fallback: Clipboard)" value="selection" icon={Icon.TextSelection} />
          <Grid.Dropdown.Item title="Clipboard" value="clipboard" icon={Icon.Clipboard} />
          <Grid.Dropdown.Item title="Custom Input" value="custom" icon={Icon.Pencil} />
        </Grid.Dropdown>
      }
    >
      {favoriteCommands.length > 0 ? (
        <Grid.Section key="__fav__" title="Pinned Favorites" subtitle={`${favoriteCommands.length}`}>
          {favoriteCommands.map((cmd) => renderGridItem(cmd, "fav:"))}
        </Grid.Section>
      ) : null}
      {recentCommands.length > 0 ? (
        <Grid.Section key="__recent__" title="Recently Used" subtitle={`${recentCommands.length}`}>
          {recentCommands.map((cmd) => renderGridItem(cmd, "recent:"))}
        </Grid.Section>
      ) : null}
      {grouped.map(([categoryId, cmds]) => (
        <Grid.Section key={categoryId} title={CATEGORY_LABELS[categoryId]} subtitle={`${cmds.length}`}>
          {cmds.map((cmd) => renderGridItem(cmd))}
        </Grid.Section>
      ))}
    </Grid>
  );
}
