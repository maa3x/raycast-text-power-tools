import { runDefinition } from "./execute";
import { CommandDefinition, TransformSettings } from "./types";

export interface PipelineStep {
  commandId: string;
  params: Record<string, string>;
}

// Do not import the full registry into direct commands through storage.
export function savedStep(step: PipelineStep): PipelineStep {
  const params = { ...step.params };
  if (step.commandId === "textPowerTools.jwt") delete params.secret;
  if (step.commandId === "textPowerTools.setTextSlot") delete params.content;
  return { ...step, params };
}

export function needsSigningKey(step: PipelineStep) {
  return step.commandId === "textPowerTools.jwt" && step.params.direction === "encodeHS256";
}

export interface PipelineDefinition {
  id: string;
  name: string;
  description?: string;
  builtIn?: boolean;
  steps: PipelineStep[];
}

export interface PipelineStepTrace {
  stepIndex: number;
  commandId: string;
  title: string;
  output: string;
  lines: number;
  chars: number;
}

export interface PipelineRunResult {
  output: string;
  steps: PipelineStepTrace[];
  warning?: string;
}

export const STARTER_PIPELINES: PipelineDefinition[] = [
  {
    id: "builtin.clean-dedupe",
    name: "Clean & Dedupe List",
    description: "Trim lines, remove blank lines, natural sort ascending, and remove duplicate lines.",
    builtIn: true,
    steps: [
      { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
      { commandId: "textPowerTools.cleanWhitespace", params: { mode: "removeBlankAll" } },
      { commandId: "textPowerTools.sortLines", params: { method: "natural", direction: "ascending" } },
      { commandId: "textPowerTools.deduplicateLines", params: { mode: "removeAll", sensitivity: "sensitive" } },
    ],
  },
  {
    id: "builtin.extract-emails",
    name: "Extract & Sort Unique Emails",
    description: "Extract unique email addresses and sort them alphabetically (case-insensitive).",
    builtIn: true,
    steps: [
      { commandId: "textPowerTools.extractPatterns", params: { pattern: "emails", unique: "yes" } },
      { commandId: "textPowerTools.sortLines", params: { method: "alphabeticalInsensitive", direction: "ascending" } },
    ],
  },
  {
    id: "builtin.normalize-slugify",
    name: "Normalize & Slugify",
    description: "Strip diacritics and convert text into a URL-safe slug.",
    builtIn: true,
    steps: [
      { commandId: "textPowerTools.sanitizeText", params: { mode: "diacritics" } },
      { commandId: "textPowerTools.slugify", params: {} },
    ],
  },
  {
    id: "builtin.minify-base64",
    name: "Minify JSON & Base64",
    description: "Minify JSON and Base64-encode the resulting payload.",
    builtIn: true,
    steps: [
      { commandId: "textPowerTools.prettifyMinify", params: { language: "json", mode: "minify", indent: "2" } },
      { commandId: "textPowerTools.base64", params: { direction: "encode", scope: "whole" } },
    ],
  },
  {
    id: "builtin.flatten-sort-json",
    name: "Flatten JSON & Sort Keys",
    description: "Flatten nested JSON into dot-notation keys and sort keys ascending.",
    builtIn: true,
    steps: [
      { commandId: "textPowerTools.jsonTransform", params: { mode: "flatten" } },
      { commandId: "textPowerTools.sortJsonKeys", params: { direction: "ascending", indent: "2" } },
    ],
  },
];

export function runPipeline(
  steps: readonly PipelineStep[],
  commandsById: ReadonlyMap<string, CommandDefinition>,
  input: string,
  clipboard: string,
  settings: TransformSettings,
  retainStepOutputs = true,
): PipelineRunResult {
  let current = input;
  const traces: PipelineStepTrace[] = [];
  const warnings: string[] = [];

  for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
    const step = steps[stepIndex];
    const definition = commandsById.get(step.commandId);
    if (!definition) {
      throw new Error(`Pipeline step ${stepIndex + 1}: unknown command "${step.commandId}".`);
    }
    if (definition.kind !== "transform" && definition.kind !== "generate") {
      throw new Error(`Pipeline step ${stepIndex + 1}: "${definition.title}" cannot run inside a pipeline.`);
    }

    const result = runDefinition(definition, {
      input: current,
      clipboard,
      params: step.params,
      settings,
    });

    current = result.output;
    if (result.warning) {
      warnings.push(result.warning);
    }

    traces.push({
      stepIndex,
      commandId: definition.id,
      title: definition.title,
      output: retainStepOutputs ? result.output : "",
      lines: result.output.length === 0 ? 0 : result.output.split(/\r?\n/).length,
      chars: result.output.length,
    });
  }

  return warnings.length > 0
    ? { output: current, steps: traces, warning: warnings.join("\n") }
    : { output: current, steps: traces };
}
