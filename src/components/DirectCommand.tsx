import { Action, ActionPanel, Detail, Icon, LaunchType, launchCommand, useNavigation } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { ReactElement, useEffect, useState, useRef } from "react";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { needsSigningKey, savedStep } from "../lib/pipelines";
import { ParameterForm } from "./ParameterForm";
import { ResultView } from "./ResultView";
import { commandNeedsInput, deliverResult, executeCommandDefinition, readInputAndClipboard } from "./executor";
import { getDirectCommandAction } from "./settings";

export interface DirectOptionListRenderProps {
  command: CommandDefinition;
  initialInput: string;
  clipboardText: string;
  onUseAsInput: (text: string, params?: Record<string, string>) => Promise<boolean>;
}

export interface DirectCommandProps {
  command: CommandDefinition;
  inlineArguments?: Partial<Record<string, string>>;
  renderOptionList?: (props: DirectOptionListRenderProps) => ReactElement;
}

type DirectViewState =
  | { status: "loading" }
  | { status: "optionList" }
  | { status: "form" }
  | { status: "result"; result: ExecutionResult }
  | { status: "error"; message: string }
  | { status: "done"; message: string };

function hasAnyInlineArgument(inlineArgs: Partial<Record<string, string>> | undefined): boolean {
  if (!inlineArgs) {
    return false;
  }
  return Object.values(inlineArgs).some((val) => val !== undefined && val !== "");
}

function canRenderOptionList(command: CommandDefinition): boolean {
  return (
    command.customView === "optionList" &&
    Boolean(command.parameters?.some((p) => p.type === "select" && (p.options?.length ?? 0) > 0))
  );
}

function buildEffectiveParams(
  definition: CommandDefinition,
  inlineArgs: Partial<Record<string, string>> | undefined,
): { params: Record<string, string>; hasAllRequired: boolean } {
  const defs = definition.parameters ?? [];
  const params: Record<string, string> = {};
  let hasAllRequired = true;

  for (const p of defs) {
    const raw = inlineArgs?.[p.name];
    const hasInlineValue = raw !== undefined && raw !== "";
    const value = hasInlineValue ? raw : (p.defaultValue ?? "");
    params[p.name] = value;
    if ((p.required && value === "") || (p.requireInlineSelection && !hasInlineValue)) {
      hasAllRequired = false;
    }
  }

  return { params, hasAllRequired: hasAllRequired && !needsSigningKey({ commandId: definition.id, params }) };
}

export function DirectCommand({ command, inlineArguments, renderOptionList }: DirectCommandProps) {
  const { push } = useNavigation();
  const [viewState, setViewState] = useState<DirectViewState>({ status: "loading" });
  const [inputText, setInputText] = useState("");
  const [clipboardText, setClipboardText] = useState("");
  const [lastParams, setLastParams] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { input: initial, clipboard: clip } = commandNeedsInput(command)
        ? await readInputAndClipboard()
        : { input: "", clipboard: "" };

      if (cancelled) {
        return;
      }

      setClipboardText(clip);
      setInputText(initial);

      if (renderOptionList && canRenderOptionList(command) && !hasAnyInlineArgument(inlineArguments)) {
        setViewState({ status: "optionList" });
        return;
      }

      const hasParams = (command.parameters?.length ?? 0) > 0;
      const { params, hasAllRequired } = buildEffectiveParams(command, inlineArguments);
      setLastParams(params);
      const shouldRunDirectly = !hasParams || hasAllRequired;

      if (!shouldRunDirectly) {
        setViewState({ status: "form" });
        return;
      }

      try {
        const action = getDirectCommandAction();
        const hasInline = hasAnyInlineArgument(inlineArguments);
        const res = await executeCommandDefinition(command, params, initial, clip, {
          saveStickyParams: hasInline,
        });
        if (cancelled) {
          return;
        }
        if (res.sideEffectOnly) {
          await deliverResult(command, res, "paste", { useHUD: true });
          if (!cancelled) {
            setViewState({ status: "done", message: res.message ?? command.title });
          }
        } else if (action === "paste" && !res.warning) {
          await deliverResult(command, res, "paste", { useHUD: true });
          if (!cancelled) {
            setViewState({
              status: "done",
              message: res.message ?? `${res.copyOnly ? "Copied" : "Pasted"}: ${command.title}`,
            });
          }
        } else {
          setViewState({ status: "result", result: res });
        }
      } catch (err) {
        if (!cancelled) {
          setViewState({ status: "error", message: err instanceof Error ? err.message : String(err) });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [command, inlineArguments, renderOptionList]);

  const hasParams = (command.parameters?.length ?? 0) > 0;

  const formParams = useRef<Record<string, string>>({});
  const handleUseAsInput = async (text: string, params = lastParams): Promise<boolean> => {
    try {
      await launchCommand({
        name: "index",
        type: LaunchType.UserInitiated,
        context: {
          initialInput: text,
          initialChainInput: inputText,
          chainSteps: [savedStep({ commandId: command.id, params })],
        },
      });
      return true;
    } catch (err) {
      await showFailureToast(err, { title: "Failed to open Text Power Tools" });
      return false;
    }
  };

  const renderParameterForm = () => (
    <ParameterForm
      command={command}
      initialInput={inputText}
      initialParams={lastParams}
      onExecute={(params, override) => {
        formParams.current = savedStep({ commandId: command.id, params }).params;
        return executeCommandDefinition(command, params, override ?? inputText, clipboardText);
      }}
      onUseAsInput={(text) => handleUseAsInput(text, formParams.current)}
    />
  );

  if (viewState.status === "loading") {
    return <Detail isLoading markdown={`Running **${command.title}**...`} />;
  }

  if (viewState.status === "optionList" && renderOptionList) {
    return renderOptionList({
      command,
      initialInput: inputText,
      clipboardText,
      onUseAsInput: handleUseAsInput,
    });
  }

  if (viewState.status === "error") {
    return (
      <Detail
        markdown={`### Error running ${command.title}\n\n${viewState.message}`}
        actions={
          hasParams ? (
            <ActionPanel>
              <Action title="Change Parameters" icon={Icon.Gear} onAction={() => push(renderParameterForm())} />
            </ActionPanel>
          ) : undefined
        }
      />
    );
  }

  if (viewState.status === "done") {
    return <Detail markdown={`### ${command.title}\n\n${viewState.message}`} />;
  }

  if (viewState.status === "result") {
    return (
      <ResultView
        command={command}
        result={viewState.result}
        input={command.kind === "generate" ? undefined : inputText}
        onUseAsInput={handleUseAsInput}
        onChangeParameters={hasParams ? () => push(renderParameterForm()) : undefined}
      />
    );
  }

  return renderParameterForm();
}
