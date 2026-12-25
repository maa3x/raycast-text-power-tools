import {
  Clipboard,
  Detail,
  Toast,
  getSelectedText,
  showHUD,
  showToast,
  useNavigation,
} from "@raycast/api";
import { useEffect, useState } from "react";
import { COMMAND_MAP } from "../lib/commands";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { CommandBrowser } from "./CommandBrowser";
import { ParameterForm } from "./ParameterForm";
import { ResultView } from "./ResultView";
import { getTransformSettings } from "./settings";
import { clearHistory, getTextSlot, setTextSlot } from "./storage";

interface DirectCommandProps {
  commandId: string;
  inlineArguments?: Record<string, string>;
}

function buildEffectiveParams(
  definition: CommandDefinition,
  inlineArgs: Record<string, string> | undefined,
): { params: Record<string, string>; hasAllRequired: boolean } {
  const defs = definition.parameters ?? [];
  const params: Record<string, string> = {};
  let hasAllRequired = true;

  for (const p of defs) {
    const raw = inlineArgs?.[p.name];
    const value = raw !== undefined && raw !== "" ? raw : (p.defaultValue ?? "");
    params[p.name] = value;
    if (p.required && value === "") {
      hasAllRequired = false;
    }
  }

  return { params, hasAllRequired };
}

export function DirectCommand({ commandId, inlineArguments }: DirectCommandProps) {
  const { push } = useNavigation();
  const cmd = COMMAND_MAP.get(commandId);
  const [isLoading, setIsLoading] = useState(true);
  const [inputText, setInputText] = useState("");
  const [clipboardText, setClipboardText] = useState("");
  const [result, setResult] = useState<ExecutionResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function runCommand(
    definition: CommandDefinition,
    params: Record<string, string>,
    currentInput: string,
    currentClipboard: string,
  ): Promise<ExecutionResult | null> {
    const settings = getTransformSettings();

    if (definition.kind === "clearHistory" && definition.historyKey) {
      await clearHistory(definition.historyKey);
      await showHUD(`Cleared history: ${definition.title}`);
      return { output: "", message: "History cleared." };
    }

    if (definition.kind === "setSlot") {
      const slotId = Number.parseInt(params.slot || String(definition.slotId ?? 1), 10) || 1;
      const content = params.content || currentInput;
      await setTextSlot(slotId, content);
      await showHUD(`Saved to Text Slot ${slotId}`);
      return { output: content, message: `Saved to text slot ${slotId}.` };
    }

    if (definition.kind === "pasteSlot") {
      const slotId = Number.parseInt(params.slot || String(definition.slotId ?? 1), 10) || 1;
      const content = await getTextSlot(slotId);
      if (!content) {
        await showToast({ style: Toast.Style.Failure, title: `Text Slot ${slotId} is empty` });
        return { output: "", warning: `Text Slot ${slotId} is empty.` };
      }
      return { output: content, message: `Text Slot ${slotId}` };
    }

    const res = definition.execute({
      input: currentInput,
      clipboard: currentClipboard,
      params,
      settings,
    });

    if (res.clipboardText !== undefined) {
      await Clipboard.copy(res.clipboardText);
    }

    return res;
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!cmd) {
        setErrorMessage(`Unknown command: ${commandId}`);
        setIsLoading(false);
        return;
      }

      const clip = (await Clipboard.readText()) ?? "";
      let initial = clip;
      try {
        const selected = await getSelectedText();
        if (selected) {
          initial = selected;
        }
      } catch {
        // No selection available; fall back to clipboard
      }

      if (cancelled) {
        return;
      }

      setClipboardText(clip);
      setInputText(initial);

      const hasParams = (cmd.parameters?.length ?? 0) > 0;
      const { params, hasAllRequired } = buildEffectiveParams(cmd, inlineArguments);
      const shouldRunDirectly = !hasParams || hasAllRequired;

      if (shouldRunDirectly) {
        try {
          const res = await runCommand(cmd, params, initial, clip);
          if (!cancelled) {
            setResult(res);
          }
        } catch (err) {
          if (!cancelled) {
            setErrorMessage(err instanceof Error ? err.message : String(err));
          }
        }
      }
      if (!cancelled) {
        setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [commandId]);

  if (!cmd) {
    return <Detail markdown={`### Error\n\nUnknown command: \`${commandId}\``} />;
  }

  if (isLoading) {
    return <Detail isLoading markdown={`Running **${cmd.title}**...`} />;
  }

  if (errorMessage) {
    return <Detail markdown={`### Error running ${cmd.title}\n\n${errorMessage}`} />;
  }

  const handleUseAsInput = (text: string) => {
    setInputText(text);
    push(<CommandBrowser navigationTitle="Text Power Tools (Chain)" />);
  };

  if (result !== null) {
    return (
      <ResultView
        command={cmd}
        result={result}
        input={cmd.kind === "generate" ? undefined : inputText}
        onUseAsInput={handleUseAsInput}
      />
    );
  }

  return (
    <ParameterForm
      command={cmd}
      initialInput={inputText}
      onExecute={(params, override) => runCommand(cmd, params, override ?? inputText, clipboardText)}
      onUseAsInput={handleUseAsInput}
    />
  );
}
