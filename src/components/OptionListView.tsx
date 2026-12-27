import {
  Action,
  ActionPanel,
  Form,
  Icon,
  Keyboard,
  LaunchType,
  List,
  launchCommand,
  useNavigation,
} from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { runDefinition } from "../lib/execute";
import { PipelineStep } from "../lib/pipelines";
import { getSafeFence } from "../lib/text";
import { CommandDefinition, CommandParameterDef } from "../lib/types";
import { ParameterForm } from "./ParameterForm";
import { ResultView } from "./ResultView";
import { commandNeedsInput, deliverResult, executeCommandDefinition, readInputAndClipboard } from "./executor";
import { getTransformSettings } from "./settings";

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
  subtitle: string;
  markdown: string;
}

function formatSingleLineSubtitle(text: string, isSample: boolean): string {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? "";
  const clipped = firstLine.length > MAX_SUBTITLE_CHARS ? `${firstLine.slice(0, MAX_SUBTITLE_CHARS)}…` : firstLine;
  const label = clipped || "(empty)";
  return isSample ? `e.g. ${label}` : label;
}

function getSmartSampleInput(
  command: CommandDefinition,
  primaryValue: string,
  secondaryValue: string | undefined,
): string {
  const idLower = command.id.toLowerCase();
  const optLower = primaryValue.toLowerCase();
  const secLower = (secondaryValue ?? "").toLowerCase();

  if (idLower.includes("color")) {
    return "#3b82f6";
  }
  if (idLower.includes("humanize")) {
    if (optLower === "cron") {
      return "*/15 9-17 * * 1-5";
    }
    if (optLower === "duration" || optLower === "durationshort") {
      return "188700000ms";
    }
    if (
      optLower === "numbershort" ||
      optLower === "numberlong" ||
      optLower === "ordinal" ||
      optLower === "numberwords"
    ) {
      return "1234567";
    }
    if (optLower === "list") {
      return "apples\nbananas\ncherries";
    }
    return "183174713 bytes";
  }
  if (idLower.includes("relativetime")) {
    return "1 hour ago";
  }
  if (idLower.includes("convertdatetime") || idLower.includes("date")) {
    return "2026-12-27";
  }
  if (idLower.includes("jsontransform")) {
    if (optLower === "unflatten") {
      return '{"a.b":1,"a.c":2}';
    }
    if (optLower === "csvtojson") {
      return "name,age\nAlice,30\nBob,25";
    }
    if (optLower === "jsontocsv") {
      return '[{"name":"Alice","age":30},{"name":"Bob","age":25}]';
    }
    return '{"b":2,"a":{"d":4,"c":3}}';
  }
  if (idLower.includes("jsonyaml")) {
    if (optLower.includes("yamltojson")) {
      return "name: Alice\nage: 30";
    }
    return '{"b":2,"a":1}';
  }
  if (idLower.includes("sortjson")) {
    return '{"b":2,"a":1}';
  }
  if (idLower.includes("prettify")) {
    const lang = secLower || optLower;
    if (lang.includes("css")) {
      return "body { color: #3b82f6; margin: 0; }";
    }
    if (lang.includes("xml")) {
      return '<root><item id="1">Hello</item></root>';
    }
    if (lang.includes("html")) {
      return "<div><span>Hello</span></div>";
    }
    if (lang.includes("sql")) {
      return "SELECT id, name FROM users WHERE active = 1;";
    }
    if (lang.includes("javascript") || lang === "js") {
      return "const greet = (name) => { return 'hi ' + name; };";
    }
    return '{"b":2,"a":1}';
  }
  if (idLower.includes("markdown")) {
    if (optLower === "htmltomd") {
      return "<h1>Hello</h1><p><strong>Bold</strong> <em>world</em></p>";
    }
    if (optLower === "extractlinks") {
      return "[Raycast](https://raycast.com) and https://example.com";
    }
    if (optLower === "extractcodeblocks") {
      return "```js\nconsole.log('hi');\n```";
    }
    return "**Hello** _world_";
  }
  if (idLower.includes("base") || idLower.includes("numberbase")) {
    return "255";
  }
  if (idLower.includes("extract")) {
    return "Contact hello@example.com or visit https://example.com";
  }
  if (idLower.includes("sortlines")) {
    return "banana\napple\ncherry";
  }
  if (idLower.includes("deduplicate")) {
    return "apple\nbanana\napple\ncherry";
  }
  if (idLower.includes("countstats")) {
    return "hello world\nsecond line";
  }
  if (idLower.includes("trimlines") || idLower.includes("cleanwhitespace")) {
    return "  hello world  \n\n  foo  ";
  }
  if (idLower.includes("sanitize")) {
    return "Café — <b>hello</b>\u001b[31m!\u001b[0m";
  }
  if (idLower.includes("commaize")) {
    return "1234567.89";
  }
  if (idLower.includes("togglequotes")) {
    return '"hello world"';
  }
  if (idLower.includes("unicodeescape")) {
    return "Café world";
  }
  if (idLower.includes("htmlxmlentities") || idLower.includes("htmlentities")) {
    return '<div>Hello & "world"</div>';
  }
  if (idLower.includes("urlencode")) {
    return "hello world?a=1&b=2";
  }
  if (idLower.includes("jsonescape")) {
    return 'line 1\n"quoted"';
  }
  if (idLower.includes("escapequotes")) {
    return 'It\'s a "test"';
  }
  if (idLower.includes("lineendings")) {
    return "line 1\nline 2\nline 3";
  }
  if (idLower.includes("inspecttext")) {
    return "Hello\u200bworld\u00a0“smart”";
  }
  if (idLower.includes("parseurl")) {
    return "https://example.com/search?q=raycast&utm_source=twitter&utm_campaign=launch#top";
  }
  if (idLower.includes("linestolist")) {
    return "alpha\nbeta\ngamma";
  }
  if (idLower.includes("jwt")) {
    return "eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJzdWIiOiIxMjM0NSIsIm5hbWUiOiJBbGljZSIsImlhdCI6MTcwMDAwMDAwMH0.";
  }
  if (idLower.includes("indentation")) {
    return "function demo() {\n  const x = 1;\n    return x;\n}";
  }
  return "hello world";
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
  const [regenNonce, setRegenNonce] = useState<number>(0);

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
      const next: Record<string, string> = { ...defaultExtraParams };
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
    [defaultExtraParams, primary, secondary, effectiveSecondaryVal, countParam, countVal],
  );

  const previews = useMemo(() => {
    void regenNonce;
    const map = new Map<string, OptionPreview>();
    const settings = getTransformSettings();

    for (const opt of options) {
      if (command.kind !== "transform" && command.kind !== "generate") {
        map.set(opt.value, {
          subtitle: "",
          markdown: `### ${opt.title}\n\n\`${command.id}\``,
        });
        continue;
      }

      const isSample = command.kind === "transform" && inputText.trim() === "";
      const sampleText = isSample ? getSmartSampleInput(command, opt.value, effectiveSecondaryVal) : "";
      const baseInput = isSample ? sampleText : inputText;
      const isTruncated = baseInput.length > MAX_PREVIEW_INPUT_CHARS;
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
          ? `_Sample input: \`${sampleText.replace(/\r?\n/g, " ")}\`_`
          : isTruncated
            ? `_Previewed first ${MAX_PREVIEW_INPUT_CHARS} chars_`
            : "";
        const warningNote = res.warning ? `> **Warning:** ${res.warning}` : "";
        const markdown = [`### ${opt.title}`, note, warningNote, `${fence}text\n${outPreview || "(empty)"}\n${fence}`]
          .filter(Boolean)
          .join("\n\n");
        map.set(opt.value, { subtitle, markdown });
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        map.set(opt.value, {
          subtitle: `Error: ${message}`,
          markdown: `### ${opt.title}\n\n**Preview Error:** ${message}`,
        });
      }
    }
    return map;
  }, [command, options, inputText, clipText, effectiveSecondaryVal, buildParams, regenNonce]);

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
        context: { initialInput: text },
      });
      return true;
    } catch (err) {
      await showFailureToast(err, { title: "Failed to open Text Power Tools" });
      return false;
    }
  };

  async function runOption(optValue: string, mode: "detail" | "paste" | "copy" | "useAsInput") {
    const execParams = buildParams(optValue);
    try {
      const res = await executeCommandDefinition(command, execParams, inputText, clipText);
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
        onExecute={async (formParams, override) => {
          lastFormParams = formParams;
          const res = await executeCommandDefinition(command, formParams, override ?? inputText, clipText);
          onExecuted?.(formParams);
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
        onExecute={async (formParams, override) => {
          const res = await executeCommandDefinition(command, formParams, override ?? inputText, clipText);
          onExecuted?.(formParams);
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
              {COUNT_OPTIONS.map((n) => (
                <List.Dropdown.Item key={n} value={n} title={`${n} item${n === "1" ? "" : "s"}`} />
              ))}
            </List.Dropdown.Section>
          </List.Dropdown>
        ) : undefined
      }
    >
      {options.map((opt) => {
        const preview = previews.get(opt.value);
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
                <Action title="Paste Result" icon={Icon.Document} onAction={() => void runOption(opt.value, "paste")} />
                <Action
                  title="Copy Result to Clipboard"
                  icon={Icon.Clipboard}
                  shortcut={Keyboard.Shortcut.Common.Copy}
                  onAction={() => void runOption(opt.value, "copy")}
                />
                <Action
                  title="View Full Result"
                  icon={Icon.Eye}
                  shortcut={{
                    macOS: { modifiers: ["cmd"], key: "return" },
                    Windows: { modifiers: ["ctrl"], key: "return" },
                  }}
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
                <Action
                  title={hasExtraParams ? "Configure All Parameters" : "Configure in Form"}
                  icon={Icon.Gear}
                  shortcut={{
                    macOS: { modifiers: ["cmd"], key: "g" },
                    Windows: { modifiers: ["ctrl"], key: "g" },
                  }}
                  onAction={() => openParameterForm(opt.value)}
                />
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
