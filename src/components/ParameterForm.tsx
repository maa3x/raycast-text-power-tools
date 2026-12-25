import { Action, ActionPanel, Form, Toast, showToast, useNavigation } from "@raycast/api";
import { useEffect, useState } from "react";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { ResultView } from "./ResultView";
import { getHistory, pushHistory } from "./storage";

interface ParameterFormProps {
  command: CommandDefinition;
  initialInput: string;
  onExecute: (params: Record<string, string>, inputOverride?: string) => Promise<ExecutionResult | null>;
  onUseAsInput?: (text: string) => void;
}

export function ParameterForm({ command, initialInput, onExecute, onUseAsInput }: ParameterFormProps) {
  const { push, pop } = useNavigation();
  const params = command.parameters ?? [];
  const [histories, setHistories] = useState<Record<string, string[]>>({});
  const [inputText, setInputText] = useState<string>(initialInput);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded: Record<string, string[]> = {};
      for (const p of params) {
        if (p.historyKey) {
          loaded[p.name] = await getHistory(p.historyKey);
        }
      }
      if (!cancelled) {
        setHistories(loaded);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [command.id]);

  async function handleSubmit(values: Record<string, string>) {
    try {
      for (const p of params) {
        if (p.required && !values[p.name]?.length) {
          await showToast({ style: Toast.Style.Failure, title: `${p.label} is required` });
          return;
        }
      }
      for (const p of params) {
        if (p.historyKey && values[p.name]) {
          await pushHistory(p.historyKey, values[p.name]);
        }
      }
      const res = await onExecute(values, command.kind === "generate" ? undefined : inputText);
      if (res) {
        if (command.kind === "setSlot") {
          pop();
          return;
        }
        push(
          <ResultView
            command={command}
            result={res}
            input={command.kind === "generate" ? undefined : inputText}
            onUseAsInput={onUseAsInput}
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

  return (
    <Form
      navigationTitle={command.title}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Run Command" onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Description title="Command" text={command.title} />
      {params.map((p) => {
        if (p.type === "select" && p.options) {
          return (
            <Form.Dropdown
              key={p.name}
              id={p.name}
              title={p.label}
              defaultValue={p.defaultValue ?? p.options[0]?.value}
            >
              {p.options.map((opt) => (
                <Form.Dropdown.Item key={opt.value} value={opt.value} title={opt.title} />
              ))}
            </Form.Dropdown>
          );
        }
        const recent = histories[p.name];
        return (
          <Form.TextField
            key={p.name}
            id={p.name}
            title={p.label}
            placeholder={p.placeholder ?? p.defaultValue}
            defaultValue={p.defaultValue ?? (recent?.[0] || "")}
            info={recent && recent.length > 0 ? `Recent: ${recent.slice(0, 3).join(", ")}` : p.description}
          />
        );
      })}
      {command.kind === "transform" ? (
        <>
          <Form.Separator />
          <Form.TextArea
            id="__input"
            title="Input Text"
            value={inputText}
            onChange={setInputText}
            placeholder="Text to transform..."
          />
        </>
      ) : null}
    </Form>
  );
}
