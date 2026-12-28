import { Action, ActionPanel, Form, Icon, Toast, showToast, useNavigation } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { useEffect, useMemo, useState } from "react";
import { PipelineStep, savedStep } from "../lib/pipelines";
import { CommandDefinition, ExecutionResult } from "../lib/types";
import { ResultView } from "./ResultView";
import { deliverResult } from "./executor";
import { getHistory, getSavedCommandParams, resetCommandParams } from "./storage";

interface ParameterFormProps {
  command: CommandDefinition;
  initialInput: string;
  initialParams?: Record<string, string>;
  chainSteps?: PipelineStep[];
  navigationTitle?: string;
  onExecute: (params: Record<string, string>, inputOverride?: string) => Promise<ExecutionResult>;
  onUseAsInput?: (text: string) => void | boolean | Promise<void | boolean>;
}

const NUMBER_FIELD_REGEX = /^-?\d+$/;

export function ParameterForm({
  command,
  initialInput,
  initialParams,
  chainSteps,
  navigationTitle,
  onExecute,
  onUseAsInput,
}: ParameterFormProps) {
  const { push, pop } = useNavigation();
  const params = useMemo(() => command.parameters ?? [], [command]);
  const [histories, setHistories] = useState<Record<string, string[]>>({});
  const [savedParams, setSavedParams] = useState<Record<string, string> | undefined>(undefined);
  const [isReady, setIsReady] = useState<boolean>(params.length === 0);
  const [direction, setDirection] = useState(initialParams?.direction);
  const [secretNonce, setSecretNonce] = useState(0);
  const [resetNonce, setResetNonce] = useState<number>(0);
  const [ignoreInitialParams, setIgnoreInitialParams] = useState<boolean>(false);
  const [inputText, setInputText] = useState<string>(initialInput);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    setInputText(initialInput);
  }, [initialInput]);

  useEffect(() => {
    let cancelled = false;
    if (params.length === 0) {
      setIsReady(true);
      return;
    }
    (async () => {
      const historyPromise = (async () => {
        const loaded: Record<string, string[]> = {};
        for (const p of params) {
          if (p.historyKey) {
            loaded[p.name] = await getHistory(p.historyKey);
          }
        }
        return loaded;
      })();
      const [loadedHistories, loadedSaved] = await Promise.all([
        historyPromise,
        getSavedCommandParams(command.id).catch(() => undefined),
      ]);
      if (!cancelled) {
        setHistories(loadedHistories);
        setSavedParams(loadedSaved);
        setDirection((prev) => prev || loadedSaved?.direction);
        setIsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [command.id, params]);

  async function handleResetToDefaults() {
    try {
      await resetCommandParams(command.id);
      setSavedParams(undefined);
      setIgnoreInitialParams(true);
      setDirection(undefined);
      setFieldErrors({});
      setResetNonce((n) => n + 1);
      await showToast({ style: Toast.Style.Success, title: "Parameters reset to defaults" });
    } catch (err) {
      await showFailureToast(err, { title: "Failed to reset parameters" });
    }
  }

  async function handleSubmit(formValues: Record<string, string>) {
    try {
      const { __input: _ignoredInput, ...values } = formValues;
      void _ignoredInput;
      const nextErrors: Record<string, string | undefined> = {};
      let firstError: { title: string; message: string } | null = null;

      for (const p of params) {
        const raw = values[p.name];
        if (p.required && !raw?.length) {
          const message = `${p.label} is required`;
          nextErrors[p.name] = message;
          firstError ??= { title: "Missing Required Field", message };
          continue;
        }
        if (p.type === "number" && raw !== undefined && raw.trim() !== "" && !NUMBER_FIELD_REGEX.test(raw.trim())) {
          const message = `${p.label} must be a valid integer`;
          nextErrors[p.name] = message;
          firstError ??= { title: "Invalid Number", message };
          continue;
        }
        if (p.type === "float" && raw !== undefined && raw.trim() !== "" && !Number.isFinite(Number(raw.trim()))) {
          const message = `${p.label} must be a valid number`;
          nextErrors[p.name] = message;
          firstError ??= { title: "Invalid Number", message };
        }
      }

      if (firstError) {
        setFieldErrors(nextErrors);
        await showFailureToast(firstError.message, { title: firstError.title });
        return;
      }

      setFieldErrors({});
      const effectiveInput = command.kind === "generate" ? undefined : inputText;
      if (values.secret) setSecretNonce((n) => n + 1);
      const res = await onExecute(values, effectiveInput);
      if (res.sideEffectOnly) {
        await deliverResult(command, res, "copy", { useHUD: false });
        pop();
        return;
      }
      push(
        <ResultView
          command={command}
          result={res}
          input={effectiveInput}
          chainSteps={chainSteps ? [...chainSteps, savedStep({ commandId: command.id, params: values })] : undefined}
          onChangeParameters={() => pop()}
          onUseAsInput={
            onUseAsInput
              ? async (text: string) => {
                  setInputText(text);
                  return await onUseAsInput(text);
                }
              : undefined
          }
        />,
      );
    } catch (err) {
      await showFailureToast(err, { title: "Command failed" });
    }
  }

  return (
    <Form
      isLoading={!isReady}
      navigationTitle={navigationTitle}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Run Command" onSubmit={handleSubmit} />
          {params.length > 0 ? (
            <Action
              title="Reset Parameters to Defaults"
              icon={Icon.RotateAntiClockwise}
              shortcut={{
                macOS: { modifiers: ["cmd", "shift"], key: "r" },
                Windows: { modifiers: ["ctrl", "shift"], key: "r" },
              }}
              onAction={() => void handleResetToDefaults()}
            />
          ) : null}
        </ActionPanel>
      }
    >
      <Form.Description title="Command" text={command.title} />
      {isReady
        ? params.map((p) => {
            const initialParam = !ignoreInitialParams ? initialParams?.[p.name] : undefined;
            const hasInitialParam = initialParam !== undefined && initialParam !== "";
            const hasSavedParam =
              p.persist !== false &&
              savedParams !== undefined &&
              Object.prototype.hasOwnProperty.call(savedParams, p.name) &&
              typeof savedParams[p.name] === "string";
            const savedParam = hasSavedParam ? savedParams[p.name] : undefined;
            const fieldKey = `${p.name}-${resetNonce}`;

            if (p.type === "select" && p.options) {
              const validInitial =
                hasInitialParam && p.options.some((opt) => opt.value === initialParam) ? initialParam : undefined;
              const validSaved =
                savedParam !== undefined && p.options.some((opt) => opt.value === savedParam) ? savedParam : undefined;
              return (
                <Form.Dropdown
                  key={fieldKey}
                  id={p.name}
                  title={p.label}
                  onChange={p.name === "direction" ? setDirection : undefined}
                  defaultValue={validInitial ?? validSaved ?? p.defaultValue ?? p.options[0]?.value}
                >
                  {p.options.map((opt) => (
                    <Form.Dropdown.Item key={opt.value} value={opt.value} title={opt.title} />
                  ))}
                </Form.Dropdown>
              );
            }
            if (p.persist === false && p.name === "secret") {
              if (direction !== "encodeHS256") return null;
              return <Form.PasswordField key={secretNonce} id={p.name} title={p.label} placeholder={p.placeholder} />;
            }
            const recent = histories[p.name];
            const usableSaved = savedParam !== undefined && (!p.required || savedParam !== "") ? savedParam : undefined;
            const initialValue = hasInitialParam
              ? initialParam
              : (usableSaved ?? p.defaultValue ?? (recent?.[0] || ""));
            return (
              <Form.TextField
                key={fieldKey}
                id={p.name}
                title={p.label}
                placeholder={p.placeholder ?? p.defaultValue}
                defaultValue={initialValue}
                error={fieldErrors[p.name]}
                onChange={() => {
                  if (fieldErrors[p.name]) {
                    setFieldErrors((prev) => ({ ...prev, [p.name]: undefined }));
                  }
                }}
                info={recent && recent.length > 0 ? `Recent: ${recent.slice(0, 3).join(", ")}` : undefined}
              />
            );
          })
        : null}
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
