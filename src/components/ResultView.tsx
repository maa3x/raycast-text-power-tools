import {
  Action,
  ActionPanel,
  Clipboard,
  Detail,
  Form,
  Icon,
  Keyboard,
  Toast,
  showToast,
  useNavigation,
} from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useMemo, useState } from "react";
import { formatUnifiedDiff } from "../lib/diff";
import { PipelineStep } from "../lib/pipelines";
import { getSafeFence } from "../lib/text";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { deliverResult, showDeliveryHUD } from "./executor";
import { getDefaultResultViewMode } from "./settings";
import { savePipeline } from "./storage";

interface ResultViewProps {
  command: CommandDefinition;
  result: ExecutionResult;
  input?: string;
  chainSteps?: PipelineStep[];
  onUseAsInput?: (text: string) => void | boolean | Promise<void | boolean>;
  onChangeParameters?: () => void;
}

function formatStats(text: string): string {
  const lines = text.length === 0 ? 0 : text.split(/\r?\n/).length;
  const chars = text.length;
  return `${lines.toLocaleString("en-US")} ${lines === 1 ? "line" : "lines"} · ${chars.toLocaleString("en-US")} ${chars === 1 ? "char" : "chars"}`;
}

const LANGUAGES = [
  "text",
  "json",
  "html",
  "xml",
  "javascript",
  "typescript",
  "css",
  "sql",
  "yaml",
  "markdown",
  "bash",
  "diff",
  "python",
] as const;

type HighlightLanguage = (typeof LANGUAGES)[number];

function detectLanguage(command: CommandDefinition, output: string): HighlightLanguage {
  const trimmed = output.trim();
  if (!trimmed) {
    return "text";
  }

  // Command-specific hints
  const idLower = command.id.toLowerCase();
  if (
    idLower.includes("sortjsonkeys") ||
    idLower.includes("jwt") ||
    idLower.includes("jsonescape") ||
    idLower.includes("parseurl")
  ) {
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      return "json";
    }
  }
  if (idLower.includes("jsontransform")) {
    if (/^\s*export\s+interface\s+/m.test(trimmed)) {
      return "typescript";
    }
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      return "json";
    }
    return "text";
  }
  if (idLower.includes("markdowntools")) {
    if (/^<(?:!DOCTYPE|html|h[1-6]|p|div|ul|ol|table|blockquote|pre)\b/i.test(trimmed)) {
      return "html";
    }
    return "markdown";
  }
  if (idLower.includes("linestolist")) {
    if (trimmed.startsWith('["') || trimmed === "[]") {
      return "json";
    }
    if (trimmed.startsWith("(") && trimmed.endsWith(")")) {
      return "sql";
    }
    if (/^(?:- |\d+\. )/m.test(trimmed)) {
      return "markdown";
    }
  }
  if (idLower.includes("htmlxmlentities")) {
    return /^<\?xml\b/i.test(trimmed) ? "xml" : "html";
  }
  if (idLower.includes("jsonyaml")) {
    if (
      trimmed.length <= 200_000 &&
      ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]")))
    ) {
      try {
        JSON.parse(trimmed);
        return "json";
      } catch {
        // Fall through to YAML
      }
    }
    return "yaml";
  }
  if (idLower.includes("prettifyminify")) {
    if (
      trimmed.length <= 200_000 &&
      ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]")))
    ) {
      try {
        JSON.parse(trimmed);
        return "json";
      } catch {
        // Not valid JSON
      }
    }
    if (/^<\?xml\b/i.test(trimmed)) {
      return "xml";
    }
    if (
      /^\s*(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|WITH\s+)/i.test(trimmed)
    ) {
      return "sql";
    }
    if (/[.#@]?[a-zA-Z_-][\w-]*\s*\{[^{}]*:[^{}]*/.test(trimmed) && !/\b(const|let|var|function)\b/.test(trimmed)) {
      return "css";
    }
    if (/^<[a-zA-Z][\w:-]*(\s[^>]*)?>[\s\S]*<\/[a-zA-Z][\w:-]*>$/.test(trimmed)) {
      return "xml";
    }
  }

  // Content-based detection
  if (
    trimmed.length <= 200_000 &&
    ((trimmed.startsWith("{") && trimmed.endsWith("}")) || (trimmed.startsWith("[") && trimmed.endsWith("]")))
  ) {
    try {
      JSON.parse(trimmed);
      return "json";
    } catch {
      // Not valid JSON
    }
  }

  const sample = trimmed.length > 16_384 ? trimmed.slice(0, 16_384) : trimmed;

  if (/^<\?xml\b/i.test(sample)) {
    return "xml";
  }
  if (
    /^<!DOCTYPE html>/i.test(sample) ||
    /<(html|head|body|div|span|section|article|main|table|form|button|a|p)\b/i.test(sample)
  ) {
    return "html";
  }
  if (/^<[a-zA-Z][\w:-]*(\s[^>]*)?>[\s\S]*<\/[a-zA-Z][\w:-]*>$/.test(sample)) {
    return "xml";
  }
  if (/^(diff --git|---\s|@@\s)/m.test(sample)) {
    return "diff";
  }
  if (/^\s*(SELECT|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE)\b/i.test(sample)) {
    return "sql";
  }
  if (/^#!\/(usr\/bin\/env\s+)?(ba|z|k)?sh\b/.test(sample)) {
    return "bash";
  }
  if (/\b(interface|type)\s+[A-Z]\w*\s*[={]|:\s*(string|number|boolean|unknown)\b/.test(sample)) {
    return "typescript";
  }
  if (/\b(const|let|var|function|export|import)\b/.test(sample) && /[;{}]/.test(sample)) {
    return "javascript";
  }
  if (/\bdef\s+\w+\s*\(.*\)\s*:|\bclass\s+\w+.*:/.test(sample)) {
    return "python";
  }
  if (/^\s*[.#]?[a-zA-Z_-][\w-]*\s*\{[^{}]*:[^{}]*;\s*\}/m.test(sample)) {
    return "css";
  }
  if (sample.includes("\n") && /^#{1,6}\s+\S+/m.test(sample)) {
    return "markdown";
  }
  if (sample.includes("\n")) {
    const lines = sample.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const yamlMatches = lines.filter((l) => /^\s*[a-zA-Z0-9_-]+:\s*.+$/.test(l)).length;
    if (lines.length >= 2 && yamlMatches / lines.length >= 0.6) {
      return "yaml";
    }
  }

  return "text";
}

export function ResultView({ command, result, input, chainSteps, onUseAsInput, onChangeParameters }: ResultViewProps) {
  const { push, pop } = useNavigation();
  const display = result.output;
  const detectedLanguage = useMemo(() => detectLanguage(command, display), [command, display]);
  const [selectedLanguage, setSelectedLanguage] = useState<HighlightLanguage | null>(null);
  const [showDiff, setShowDiff] = useState<boolean>(() => input !== undefined && getDefaultResultViewMode() === "diff");
  const activeLanguage = selectedLanguage ?? detectedLanguage;

  const canShowDiff = input !== undefined;
  const diffResult = useMemo(
    () => (showDiff && canShowDiff ? formatUnifiedDiff(input, display) : null),
    [showDiff, canShowDiff, input, display],
  );

  const fence = useMemo(() => getSafeFence(display), [display]);
  const diffFence = useMemo(() => getSafeFence(diffResult?.diff ?? ""), [diffResult]);

  const markdown = useMemo(() => {
    const sections = [
      `### ${command.title}`,
      result.warning ? `> **Warning:** ${result.warning}` : "",
      result.message ? `_${result.message}_` : "",
    ];

    if (showDiff && diffResult) {
      if (!diffResult.changed) {
        sections.push("No changes — output matches input.");
      } else {
        sections.push(`**Diff:** +${diffResult.added} / -${diffResult.removed} lines`);
        sections.push(`${diffFence}diff\n${diffResult.diff}\n${diffFence}`);
      }
    } else {
      sections.push(`${fence}${activeLanguage}\n${display || "(empty)"}\n${fence}`);
    }

    return sections.filter(Boolean).join("\n\n");
  }, [command.title, result.warning, result.message, showDiff, diffResult, diffFence, fence, activeLanguage, display]);

  function openSaveChainForm() {
    if (!chainSteps || chainSteps.length < 2) {
      return;
    }
    const defaultName = `Chain (${chainSteps.length} steps)`;
    push(
      <Form
        navigationTitle="Save Chain as Pipeline"
        actions={
          <ActionPanel>
            <Action.SubmitForm
              title="Save Pipeline"
              icon={Icon.SaveDocument}
              onSubmit={async (values: { name: string; description: string }) => {
                const name = (values.name ?? "").trim();
                if (!name) {
                  await showFailureToast("Pipeline name is required", { title: "Missing Name" });
                  return;
                }
                try {
                  await savePipeline({
                    id: `custom.${Date.now().toString(36)}.${Math.random().toString(36).slice(2, 6)}`,
                    name,
                    description: (values.description ?? "").trim() || undefined,
                    builtIn: false,
                    steps: chainSteps.map((step) => ({
                      commandId: step.commandId,
                      params: { ...step.params },
                    })),
                  });
                  await showToast({
                    style: Toast.Style.Success,
                    title: "Pipeline saved",
                    message: name,
                  });
                  pop();
                } catch (err) {
                  await showFailureToast(err, { title: "Failed to save pipeline" });
                }
              }}
            />
          </ActionPanel>
        }
      >
        <Form.TextField id="name" title="Pipeline Name" placeholder="e.g. Clean & Format" defaultValue={defaultName} />
        <Form.TextArea
          id="description"
          title="Description"
          placeholder="Optional description of what this pipeline does..."
        />
        <Form.Description
          title="Steps"
          text={chainSteps.map((step, idx) => `${idx + 1}. ${step.commandId}`).join("\n")}
        />
      </Form>,
    );
  }

  return (
    <Detail
      markdown={markdown}
      metadata={
        <Detail.Metadata>
          <Detail.Metadata.Label title="Command ID" text={command.id} />
          <Detail.Metadata.Label title="Syntax" text={showDiff && diffResult ? "diff" : activeLanguage} />
          <Detail.Metadata.Separator />
          {input !== undefined ? <Detail.Metadata.Label title="Input" text={formatStats(input)} /> : null}
          <Detail.Metadata.Label title="Output" text={formatStats(display)} />
          {showDiff && diffResult && diffResult.changed ? (
            <Detail.Metadata.Label title="Changes" text={`+${diffResult.added} / -${diffResult.removed} lines`} />
          ) : null}
        </Detail.Metadata>
      }
      actions={
        <ActionPanel>
          {result.copyOnly ? (
            <Action
              title="Copy Result to Clipboard"
              icon={Icon.Clipboard}
              onAction={async () => {
                try {
                  await deliverResult(command, result, "copy", { useHUD: true });
                } catch (err) {
                  await showFailureToast(err, { title: "Failed to copy result" });
                }
              }}
            />
          ) : (
            <>
              <Action
                title="Paste Result"
                icon={Icon.Document}
                onAction={async () => {
                  try {
                    await deliverResult(command, result, "paste", { useHUD: true });
                  } catch (err) {
                    await showFailureToast(err, { title: "Failed to paste result" });
                  }
                }}
              />
              <Action
                title="Copy Result to Clipboard"
                icon={Icon.Clipboard}
                shortcut={Keyboard.Shortcut.Common.Copy}
                onAction={async () => {
                  try {
                    await deliverResult(command, result, "copy", { useHUD: true });
                  } catch (err) {
                    await showFailureToast(err, { title: "Failed to copy result" });
                  }
                }}
              />
            </>
          )}
          {canShowDiff ? (
            <Action
              title={showDiff ? "Hide Diff" : "Toggle Diff"}
              icon={Icon.Switch}
              shortcut={{
                macOS: { modifiers: ["cmd"], key: "d" },
                Windows: { modifiers: ["ctrl"], key: "d" },
              }}
              onAction={() => setShowDiff((prev) => !prev)}
            />
          ) : null}
          {chainSteps && chainSteps.length >= 2 ? (
            <Action
              title="Save Chain as Pipeline"
              icon={Icon.SaveDocument}
              shortcut={Keyboard.Shortcut.Common.Save}
              onAction={openSaveChainForm}
            />
          ) : null}
          {onChangeParameters ? (
            <Action
              title="Change Parameters"
              icon={Icon.Gear}
              shortcut={Keyboard.Shortcut.Common.Edit}
              onAction={onChangeParameters}
            />
          ) : null}
          {onUseAsInput ? (
            <Action
              title="Use Result as Input"
              icon={Icon.ArrowClockwise}
              shortcut={{
                macOS: { modifiers: ["cmd", "shift"], key: "u" },
                Windows: { modifiers: ["ctrl", "shift"], key: "u" },
              }}
              onAction={async () => {
                try {
                  const ok = await onUseAsInput(display);
                  if (ok !== false) {
                    await showToast({ style: Toast.Style.Success, title: "Result loaded as input" });
                  }
                } catch (err) {
                  await showFailureToast(err, { title: "Failed to load result as input" });
                }
              }}
            />
          ) : null}
          {result.clipboardText !== undefined && !result.copyOnly ? (
            <Action
              title="Copy Matched Text to Clipboard"
              icon={Icon.Clipboard}
              onAction={async () => {
                try {
                  await Clipboard.copy(result.clipboardText ?? "");
                  await showDeliveryHUD("Copied matched text to clipboard");
                } catch (err) {
                  await showFailureToast(err, { title: "Failed to copy matched text" });
                }
              }}
            />
          ) : null}
          <ActionPanel.Submenu
            title="Syntax Highlight"
            icon={Icon.Code}
            shortcut={{
              macOS: { modifiers: ["cmd"], key: "l" },
              Windows: { modifiers: ["ctrl"], key: "l" },
            }}
          >
            {LANGUAGES.map((lang) => (
              <Action
                key={lang}
                title={lang === detectedLanguage ? `${lang} (Auto)` : lang}
                icon={lang === activeLanguage ? Icon.Checkmark : Icon.Dot}
                onAction={() => setSelectedLanguage(lang)}
              />
            ))}
          </ActionPanel.Submenu>
        </ActionPanel>
      }
    />
  );
}
