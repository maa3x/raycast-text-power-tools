import { pasteShortcut, viewShortcut, configureShortcut } from "./shortcuts";
import {
  Action,
  ActionPanel,
  Form,
  Icon,
  Keyboard,
  LaunchType,
  List,
  Toast,
  launchCommand,
  showToast,
  useNavigation,
} from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { runDefinition } from "../lib/execute";
import { PipelineStep, savedStep, needsSigningKey } from "../lib/pipelines";
import { ToolPreset } from "../lib/presets";
import { getSmartSampleInput } from "../lib/preview";
import { getSafeFence } from "../lib/text";
import { describeColorOnBackgrounds } from "../lib/transforms/convert";
import { detectCodeLanguage } from "../lib/transforms/prettify";
import { CommandDefinition, CommandParameterDef, ExecutionResult } from "../lib/types";
import { ParameterForm } from "./ParameterForm";
import { ManagePresetsList, SavePresetForm } from "./PresetForms";
import { ResultView } from "./ResultView";
import { commandNeedsInput, deliverResult, executeCommandDefinition, readInputAndClipboard } from "./executor";
import { getTransformSettings } from "./settings";
import { getSavedCommandParams, getToolPresets, resetCommandParams } from "./storage";

const MAX_PREVIEW_INPUT_CHARS = 2000;
const MAX_SUBTITLE_CHARS = 60;
const COUNT_OPTIONS = ["1", "5", "10", "25", "50", "100"];

interface OptionListViewProps {
  command: CommandDefinition;
  initialInput?: string;
  clipboardText?: string;
  chainSteps?: PipelineStep[];
  onUseAsInput?: (text: string, params?: Record<string, string>) => void | boolean | Promise<void | boolean>;
  onExecuted?: (params?: Record<string, string>) => void;
}

interface OptionPreview {
  result?: ExecutionResult;
  subtitle: string;
  markdown: string;
}

function formatSingleLineSubtitle(text: string, isSample: boolean): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const clipped = firstLine.length > MAX_SUBTITLE_CHARS ? `${firstLine.slice(0, MAX_SUBTITLE_CHARS)}…` : firstLine;
  const label = clipped || "(empty)";
  return isSample ? `e.g. ${label}` : label;
}

function getDefaultParamValue(param: CommandParameterDef): string {
  if (param.defaultValue !== undefined) {
    return param.defaultValue;
  }
  if (param.type === "select") {
    return param.options?.[0]?.value ?? "";
  }
  return "";
}

export function OptionListView({
  command,
  initialInput,
  clipboardText,
  chainSteps,
  onUseAsInput,
  onExecuted,
}: OptionListViewProps) {
  const { push, pop } = useNavigation();
  const hasInitialInput = initialInput !== undefined;

  const [inputText, setInputText] = useState<string>(initialInput ?? "");
  const [clipText, setClipText] = useState<string>(clipboardText ?? "");
  const [isLoading, setIsLoading] = useState<boolean>(!hasInitialInput);
  const [showPreview, setShowPreview] = useState<boolean>(true);
  const refreshSeqRef = useRef<number>(0);

  const params = useMemo(() => command.parameters ?? [], [command]);
  const primary = useMemo(() => params.find((p) => p.type === "select" && (p.options?.length ?? 0) > 0), [params]);
  const secondary = useMemo(
    () => params.find((p) => p !== primary && p.type === "select" && (p.options?.length ?? 0) > 0),
    [params, primary],
  );
  const countParam = useMemo(
    () => (!secondary ? params.find((p) => p.name === "count" && p.type === "number") : undefined),
    [params, secondary],
  );
  const defaultExtraParams = useMemo(() => {
    const extras: Record<string, string> = {};
    for (const p of params) {
      if (p !== primary && p !== secondary && p !== countParam) {
        extras[p.name] = getDefaultParamValue(p);
      }
    }
    return extras;
  }, [params, primary, secondary, countParam]);

  const hasExtraParams = useMemo(
    () => params.some((p) => p !== primary && p !== secondary && p !== countParam),
    [params, primary, secondary, countParam],
  );

  const [secondaryVal, setSecondaryVal] = useState<string>(() => (secondary ? getDefaultParamValue(secondary) : ""));
  const [countVal, setCountVal] = useState<string>(() => {
    if (!countParam) {
      return "5";
    }
    const def = getDefaultParamValue(countParam);
    return COUNT_OPTIONS.includes(def) ? def : "5";
  });
  const [savedExtraParams, setSavedExtraParams] = useState<Record<string, string>>({});
  const [presets, setPresets] = useState<ToolPreset[]>([]);
  const [selectedItemId, setSelectedItemId] = useState<string | undefined>(undefined);
  const [regenNonce, setRegenNonce] = useState<number>(0);
  const restoredSelectionRef = useRef<boolean>(false);
  const userChangedSelectionRef = useRef<boolean>(false);
  const autoSelectedRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    void getToolPresets(command.id)
      .then((loaded) => {
        if (!cancelled) {
          setPresets(loaded);
        }
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      cancelled = true;
    };
  }, [command.id]);

  const countOptions = useMemo(() => {
    if (COUNT_OPTIONS.includes(countVal)) {
      return COUNT_OPTIONS;
    }
    return [countVal, ...COUNT_OPTIONS];
  }, [countVal]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const saved = await getSavedCommandParams(command.id);
        if (cancelled || !saved) {
          return;
        }
        const extras: Record<string, string> = {};
        for (const p of params) {
          if (p !== primary && p !== secondary && p !== countParam && p.persist !== false) {
            if (Object.prototype.hasOwnProperty.call(saved, p.name) && typeof saved[p.name] === "string") {
              extras[p.name] = saved[p.name];
            }
          }
        }
        setSavedExtraParams(extras);
        if (secondary && saved[secondary.name] && secondary.options?.some((o) => o.value === saved[secondary.name])) {
          setSecondaryVal(saved[secondary.name]);
        }
        if (countParam && saved[countParam.name] && /^\d+$/.test(saved[countParam.name].trim())) {
          setCountVal(saved[countParam.name].trim());
        }
        if (
          !restoredSelectionRef.current &&
          primary &&
          saved[primary.name] &&
          primary.options?.some((o) => o.value === saved[primary.name])
        ) {
          restoredSelectionRef.current = true;
          setSelectedItemId(saved[primary.name]);
        }
      } catch {
        // Non-fatal
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [command.id, params, primary, secondary, countParam]);

  const effectiveSecondaryVal = useMemo(() => {
    if (!secondary) {
      return "";
    }
    if (secondary.options?.some((opt) => opt.value === secondaryVal)) {
      return secondaryVal;
    }
    return getDefaultParamValue(secondary);
  }, [secondary, secondaryVal]);

  const options = useMemo(() => primary?.options ?? [], [primary]);

  // For prettifyMinify, pre-select detected language when user hasn't manually changed selection.
  useEffect(() => {
    if (command.id !== "textPowerTools.prettifyMinify" || isLoading || userChangedSelectionRef.current) {
      return;
    }
    if (!inputText || !primary?.options) {
      return;
    }
    const detected = detectCodeLanguage(inputText);
    if (detected && primary.options.some((o) => o.value === detected)) {
      autoSelectedRef.current = detected;
      restoredSelectionRef.current = true;
      setSelectedItemId(detected);
    }
  }, [command.id, inputText, isLoading, primary]);

  const loadInput = useCallback(async () => {
    const seq = ++refreshSeqRef.current;
    setIsLoading(true);
    try {
      const { input, clipboard } = commandNeedsInput(command)
        ? await readInputAndClipboard()
        : { input: "", clipboard: "" };
      if (seq !== refreshSeqRef.current) {
        return;
      }
      setInputText(input);
      setClipText(clipboard);
    } finally {
      if (seq === refreshSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [command]);

  useEffect(() => {
    if (hasInitialInput) {
      return;
    }
    void loadInput();
    return () => {
      refreshSeqRef.current += 1;
    };
  }, [hasInitialInput, loadInput]);

  const buildParams = useCallback(
    (optValue: string): Record<string, string> => {
      const next: Record<string, string> = { ...defaultExtraParams, ...savedExtraParams };
      if (primary) {
        next[primary.name] = optValue;
      }
      if (secondary) {
        next[secondary.name] = effectiveSecondaryVal;
      }
      if (countParam) {
        next[countParam.name] = countVal;
      }
      return next;
    },
    [defaultExtraParams, savedExtraParams, primary, secondary, effectiveSecondaryVal, countParam, countVal],
  );

  async function handleResetToDefaults() {
    try {
      await resetCommandParams(command.id);
      setSavedExtraParams({});
      setSecondaryVal(secondary ? getDefaultParamValue(secondary) : "");
      if (countParam) {
        const def = getDefaultParamValue(countParam);
        setCountVal(COUNT_OPTIONS.includes(def) ? def : "5");
      }
      userChangedSelectionRef.current = false;
      setSelectedItemId(primary ? (primary.defaultValue ?? primary.options?.[0]?.value) : undefined);
      await showToast({ style: Toast.Style.Success, title: "Reset to defaults" });
    } catch (err) {
      await showFailureToast(err, { title: "Failed to reset parameters" });
    }
  }

  function applyPreset(preset: ToolPreset) {
    const extras: Record<string, string> = {};
    for (const p of params) {
      if (p !== primary && p !== secondary && p !== countParam && p.persist !== false) {
        if (Object.prototype.hasOwnProperty.call(preset.params, p.name)) {
          extras[p.name] = preset.params[p.name];
        }
      }
    }
    setSavedExtraParams(extras);
    if (
      secondary &&
      preset.params[secondary.name] &&
      secondary.options?.some((o) => o.value === preset.params[secondary.name])
    ) {
      setSecondaryVal(preset.params[secondary.name]);
    }
    if (countParam && preset.params[countParam.name] && /^\d+$/.test(preset.params[countParam.name].trim())) {
      setCountVal(preset.params[countParam.name].trim());
    }
    if (
      primary &&
      preset.params[primary.name] &&
      primary.options?.some((o) => o.value === preset.params[primary.name])
    ) {
      userChangedSelectionRef.current = true;
      restoredSelectionRef.current = true;
      setSelectedItemId(preset.params[primary.name]);
    }
    void showToast({ style: Toast.Style.Success, title: `Loaded preset: ${preset.name}` });
  }

  const activeOption = selectedItemId ?? options[0]?.value;
  const previews = useMemo(() => {
    void regenNonce;
    const map = new Map<string, OptionPreview>();
    const settings = getTransformSettings();

    for (const opt of options) {
      if (isLoading || opt.value !== activeOption) continue;
      if (needsSigningKey({ commandId: command.id, params: buildParams(opt.value) })) {
        map.set(opt.value, { subtitle: "Signing key required", markdown: "Run this option to enter the signing key." });
        continue;
      }
      if (command.kind !== "transform" && command.kind !== "generate") {
        map.set(opt.value, {
          subtitle: "",
          markdown: `### ${opt.title}\n\n\`${command.id}\``,
        });
        continue;
      }

      const isSample = command.kind === "transform" && inputText === "";
      const sampleText = isSample ? getSmartSampleInput(command, opt.value, effectiveSecondaryVal) : "";
      const baseInput = isSample ? sampleText : inputText;
      const isTruncated = command.kind === "transform" && baseInput.length > MAX_PREVIEW_INPUT_CHARS;
      const previewInput = isTruncated ? baseInput.slice(0, MAX_PREVIEW_INPUT_CHARS) : baseInput;

      try {
        const res = runDefinition(command, {
          input: previewInput,
          clipboard: clipText,
          params: buildParams(opt.value),
          settings,
        });
        const subtitle = formatSingleLineSubtitle(res.output, isSample);
        const outPreview = res.output.length > 600 ? `${res.output.slice(0, 600)}…` : res.output;
        const fence = getSafeFence(outPreview);
        const note = isSample
          ? `_Sample — input: \`${sampleText.replace(/\r?\n/g, " ")}\`_`
          : isTruncated
            ? `_Preview (first ${MAX_PREVIEW_INPUT_CHARS} chars)_`
            : "_Full Result_";
        const warningNote = res.warning ? `> **Warning:** ${res.warning}` : "";
        let colorNote = "";
        if (command.id === "textPowerTools.convertColor") {
          const desc = describeColorOnBackgrounds(baseInput);
          if (desc) {
            const alphaLabel = desc.hasAlpha ? `${desc.alpha} (translucent)` : "1 (opaque)";
            const lightWcag = desc.onLight.wcagAAA ? "AAA" : desc.onLight.wcagAA ? "AA" : "Below AA";
            const darkWcag = desc.onDark.wcagAAA ? "AAA" : desc.onDark.wcagAA ? "AA" : "Below AA";
            colorNote = [
              `**Color Info (${desc.token}):** Alpha \`${alphaLabel}\``,
              `- Light (\`#ffffff\`): \`${desc.onLight.compositedHex}\` · Contrast \`${desc.onLight.contrastRatio}:1\` (${lightWcag})`,
              `- Dark (\`#000000\`): \`${desc.onDark.compositedHex}\` · Contrast \`${desc.onDark.contrastRatio}:1\` (${darkWcag})`,
            ].join("\n");
          }
        }
        const markdown = [
          `### ${opt.title}`,
          note,
          warningNote,
          `${fence}text\n${outPreview || "(empty)"}\n${fence}`,
          colorNote,
        ]
          .filter(Boolean)
          .join("\n\n");
        map.set(opt.value, { subtitle, markdown, result: isSample || isTruncated ? undefined : res });
      } catch (err) {
        const message = isTruncated
          ? "Preview limited. View the full result to validate the input."
          : err instanceof Error
            ? err.message
            : String(err);
        map.set(opt.value, {
          subtitle: message,
          markdown: `### ${opt.title}\n\n${isTruncated ? "" : "**Preview Error:** "}${message}`,
        });
      }
    }
    return map;
  }, [command, options, inputText, clipText, effectiveSecondaryVal, buildParams, regenNonce, activeOption, isLoading]);

  const handleUseAsInput = async (
    text: string,
    execParams: Record<string, string>,
    popsBeforeCallback: number,
  ): Promise<boolean> => {
    if (onUseAsInput) {
      for (let i = 0; i < popsBeforeCallback; i++) {
        pop();
      }
      const res = await onUseAsInput(text, execParams);
      return res !== false;
    }
    try {
      await launchCommand({
        name: "index",
        type: LaunchType.UserInitiated,
        context: {
          initialInput: text,
          initialChainInput: inputText,
          chainSteps: [savedStep({ commandId: command.id, params: execParams })],
        },
      });
      return true;
    } catch (err) {
      await showFailureToast(err, { title: "Failed to open Text Power Tools" });
      return false;
    }
  };

  async function inspectLocations() {
    const { suspiciousLocations } = await import("../lib/transforms/inspectText");
    const hits = suspiciousLocations(inputText);
    push(
      <List navigationTitle="Suspicious Characters">
        {!hits.length ? <List.EmptyView title="No Suspicious Characters" /> : null}
        {hits.map((hit) => (
          <List.Item
            key={hit.location}
            title={hit.label}
            subtitle={hit.location}
            actions={
              <ActionPanel>
                <Action
                  title="Copy Line and Column"
                  icon={Icon.Clipboard}
                  shortcut={Keyboard.Shortcut.Common.Copy}
                  onAction={() =>
                    deliverResult(
                      command,
                      {
                        output: hit.location,
                        history: { input: inputText, stepIds: chainSteps?.map((s) => s.commandId) },
                      },
                      "copy",
                    ).catch((error) => showFailureToast(error, { title: "Cannot copy position" }))
                  }
                />
              </ActionPanel>
            }
          />
        ))}
      </List>,
    );
  }

  async function runOption(optValue: string, mode: "detail" | "paste" | "copy" | "useAsInput") {
    if (isLoading) return;
    const execParams = buildParams(optValue);
    if (needsSigningKey({ commandId: command.id, params: execParams })) return openParameterForm(optValue);
    if (command.kind === "transform" && !inputText) return openCustomInputEditor();
    try {
      const res = await executeCommandDefinition(command, execParams, inputText, clipText, {
        chainSteps,
        preview: previews.get(optValue)?.result,
      });
      onExecuted?.(execParams);
      if (mode === "useAsInput") {
        await handleUseAsInput(res.output, execParams, 0);
        return;
      }
      if (res.sideEffectOnly) {
        await deliverResult(command, res, "copy", { useHUD: false });
        return;
      }
      if (mode === "paste" || mode === "copy") {
        await deliverResult(command, res, mode, { useHUD: true });
      } else {
        const nextChain = chainSteps ? [...chainSteps, { commandId: command.id, params: execParams }] : undefined;
        push(
          <ResultView
            command={command}
            result={res}
            input={command.kind === "generate" ? undefined : inputText}
            chainSteps={nextChain}
            onUseAsInput={(text) => handleUseAsInput(text, execParams, 1)}
          />,
        );
      }
    } catch (err) {
      await showFailureToast(err, { title: "Command failed" });
    }
  }

  function openParameterForm(optValue: string) {
    const prefilled = buildParams(optValue);
    let lastFormParams = prefilled;
    push(
      <ParameterForm
        command={command}
        navigationTitle={command.title}
        initialInput={inputText}
        initialParams={prefilled}
        chainSteps={chainSteps}
        onExecute={async (formParams, override) => {
          lastFormParams = savedStep({ commandId: command.id, params: formParams }).params;
          const res = await executeCommandDefinition(command, formParams, override ?? inputText, clipText, {
            chainSteps,
          });
          onExecuted?.(savedStep({ commandId: command.id, params: formParams }).params);
          return res;
        }}
        onUseAsInput={(text) => handleUseAsInput(text, lastFormParams, 2)}
      />,
    );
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
                setInputText(values.text ?? "");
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
          defaultValue={inputText}
        />
      </Form>,
    );
  }

  if (!primary) {
    return (
      <ParameterForm
        command={command}
        navigationTitle={command.title}
        initialInput={inputText}
        chainSteps={chainSteps}
        onExecute={async (formParams, override) => {
          const res = await executeCommandDefinition(command, formParams, override ?? inputText, clipText, {
            chainSteps,
          });
          onExecuted?.(savedStep({ commandId: command.id, params: formParams }).params);
          return res;
        }}
        onUseAsInput={onUseAsInput ? (text) => handleUseAsInput(text, {}, 2) : undefined}
      />
    );
  }

  return (
    <List
      navigationTitle={command.title}
      isLoading={isLoading}
      isShowingDetail={showPreview}
      selectedItemId={selectedItemId}
      onSelectionChange={(id) => {
        if (id) {
          restoredSelectionRef.current = true;
          if (autoSelectedRef.current !== undefined && id !== autoSelectedRef.current) {
            userChangedSelectionRef.current = true;
          } else if (autoSelectedRef.current === undefined && selectedItemId !== undefined && id !== selectedItemId) {
            userChangedSelectionRef.current = true;
          }
          setSelectedItemId(id);
        }
      }}
      searchBarPlaceholder={`Select ${primary.label.toLowerCase()}...`}
      searchBarAccessory={
        secondary ? (
          <List.Dropdown tooltip={secondary.label} value={effectiveSecondaryVal} onChange={setSecondaryVal}>
            <List.Dropdown.Section title={secondary.label}>
              {(secondary.options ?? []).map((opt) => (
                <List.Dropdown.Item key={opt.value} value={opt.value} title={opt.title} />
              ))}
            </List.Dropdown.Section>
          </List.Dropdown>
        ) : countParam ? (
          <List.Dropdown tooltip="Count" value={countVal} onChange={setCountVal}>
            <List.Dropdown.Section title="Count">
              {countOptions.map((n) => (
                <List.Dropdown.Item key={n} value={n} title={`${n} item${n === "1" ? "" : "s"}`} />
              ))}
            </List.Dropdown.Section>
          </List.Dropdown>
        ) : undefined
      }
    >
      {options.map((opt) => {
        const preview = previews.get(opt.value);
        const values = buildParams(opt.value);
        const canRun =
          !isLoading &&
          (command.kind !== "transform" || !!inputText) &&
          !needsSigningKey({ commandId: command.id, params: values }) &&
          !params.some((p) => p.required && !values[p.name]);
        return (
          <List.Item
            key={opt.value}
            id={opt.value}
            title={opt.title}
            subtitle={showPreview ? undefined : preview?.subtitle}
            keywords={[opt.title, opt.value, command.title]}
            detail={showPreview ? <List.Item.Detail markdown={preview?.markdown ?? ""} /> : undefined}
            actions={
              <ActionPanel>
                {canRun ? (
                  <>
                    {values.target !== "copy" && !preview?.result?.copyOnly && (
                      <Action
                        title="Paste Result"
                        shortcut={pasteShortcut}
                        icon={Icon.Document}
                        onAction={() => void runOption(opt.value, "paste")}
                      />
                    )}
                    <Action
                      title="Copy Result to Clipboard"
                      icon={Icon.Clipboard}
                      shortcut={Keyboard.Shortcut.Common.Copy}
                      onAction={() => void runOption(opt.value, "copy")}
                    />
                    <Action
                      title="View Full Result"
                      icon={Icon.Eye}
                      shortcut={viewShortcut}
                      onAction={() => void runOption(opt.value, "detail")}
                    />
                    <Action
                      title="Use Result as Input"
                      icon={Icon.ArrowClockwise}
                      shortcut={{
                        macOS: { modifiers: ["cmd", "shift"], key: "u" },
                        Windows: { modifiers: ["ctrl", "shift"], key: "u" },
                      }}
                      onAction={() => void runOption(opt.value, "useAsInput")}
                    />
                  </>
                ) : null}
                <Action
                  title={hasExtraParams ? "Configure All Parameters" : "Configure in Form"}
                  icon={Icon.Gear}
                  shortcut={configureShortcut}
                  onAction={() => openParameterForm(opt.value)}
                />
                {command.id === "textPowerTools.inspectText" ? (
                  <Action
                    title="Inspect Suspicious Positions"
                    icon={Icon.MagnifyingGlass}
                    onAction={() => void inspectLocations()}
                  />
                ) : null}
                <ActionPanel.Submenu title="Named Presets" icon={Icon.Bookmark}>
                  <Action
                    title="Save Current as Preset"
                    icon={Icon.Plus}
                    onAction={() =>
                      push(
                        <SavePresetForm
                          command={command}
                          params={buildParams(opt.value)}
                          onSaved={(updated) => setPresets(updated)}
                        />,
                      )
                    }
                  />
                  {presets.length > 0 ? (
                    <ActionPanel.Section title="Load Preset">
                      {presets.map((preset) => (
                        <Action
                          key={preset.id}
                          title={`Load: ${preset.name}`}
                          icon={Icon.Download}
                          onAction={() => applyPreset(preset)}
                        />
                      ))}
                    </ActionPanel.Section>
                  ) : null}
                  <Action
                    title="Manage Presets"
                    icon={Icon.List}
                    onAction={() =>
                      push(
                        <ManagePresetsList
                          command={command}
                          onLoadPreset={applyPreset}
                          onPresetsChanged={(updated) => setPresets(updated)}
                        />,
                      )
                    }
                  />
                </ActionPanel.Submenu>
                <Action
                  title={showPreview ? "Hide Preview" : "Show Preview"}
                  icon={Icon.Sidebar}
                  shortcut={{
                    macOS: { modifiers: ["cmd", "shift"], key: "p" },
                    Windows: { modifiers: ["ctrl", "shift"], key: "p" },
                  }}
                  onAction={() => setShowPreview((prev) => !prev)}
                />
                {command.kind === "generate" ? (
                  <Action
                    title="Regenerate Preview"
                    icon={Icon.ArrowClockwise}
                    shortcut={{
                      macOS: { modifiers: ["cmd", "shift"], key: "r" },
                      Windows: { modifiers: ["ctrl", "shift"], key: "r" },
                    }}
                    onAction={() => setRegenNonce((n) => n + 1)}
                  />
                ) : null}
                <Action
                  title="Edit Custom Input"
                  icon={Icon.Pencil}
                  shortcut={Keyboard.Shortcut.Common.Edit}
                  onAction={openCustomInputEditor}
                />
                <Action
                  title="Reset to Defaults"
                  icon={Icon.RotateAntiClockwise}
                  shortcut={{
                    macOS: { modifiers: ["cmd", "opt"], key: "r" },
                    Windows: { modifiers: ["ctrl", "alt"], key: "r" },
                  }}
                  onAction={() => void handleResetToDefaults()}
                />
                <Action
                  title="Refresh Input"
                  icon={Icon.ArrowClockwise}
                  shortcut={Keyboard.Shortcut.Common.Refresh}
                  onAction={() => void loadInput()}
                />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
