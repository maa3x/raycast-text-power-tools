import { parseIntParam } from "../params";
import {
  CaseTransformType,
  SELECTIVE_CASE_OPTIONS,
  SelectiveCaseType,
  changeCaseLines,
  convertCaseToCase,
  transformTextLines,
} from "../transforms/caseAndText";
import { repeatText } from "../transforms/remove";
import { CommandDefinition } from "../types";

const SELECTIVE_CASE_PARAM_OPTIONS = SELECTIVE_CASE_OPTIONS.map(({ title, value }) => ({ title, value }));

const SELECTIVE_CASES = new Set<SelectiveCaseType>(SELECTIVE_CASE_OPTIONS.map((opt) => opt.value));

function parseSelectiveCase(raw: string | undefined, fallback: SelectiveCaseType): SelectiveCaseType {
  if (raw && SELECTIVE_CASES.has(raw as SelectiveCaseType)) {
    return raw as SelectiveCaseType;
  }
  return fallback;
}

export const changeCaseCommand: CommandDefinition = {
  id: "textPowerTools.changeCase",
  cliName: "cmd-change-case",
  title: "Change Case",
  category: "ChangeCase",
  kind: "transform",
  customView: "optionList",
  keywords: [
    "case",
    "camel",
    "pascal",
    "snake",
    "kebab",
    "constant",
    "dot",
    "title",
    "sentence",
    "lower",
    "upper",
    "swap",
  ],
  parameters: [
    {
      name: "caseType",
      label: "Target Case",
      type: "select",
      defaultValue: "camelCase",
      requireInlineSelection: true,
      options: [
        { title: "camelCase", value: "camelCase" },
        { title: "PascalCase", value: "pascalCase" },
        { title: "snake_case", value: "snakeCase" },
        { title: "dash-case (kebab-case)", value: "dashCase" },
        { title: "CONSTANT_CASE", value: "constantCase" },
        { title: "dot.case", value: "dotCase" },
        { title: "Pascal_Snake_Case", value: "pascalSnakeCase" },
        { title: "Title Case", value: "titleCase" },
        { title: "Sentence case", value: "sentenceCase" },
        { title: "lowercase", value: "lowerCase" },
        { title: "UPPERCASE", value: "upperCase" },
        { title: "SpOnGe cAsE", value: "spongeCase" },
        { title: "sWAP cASE", value: "swapCase" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: changeCaseLines(ctx.input, (ctx.params.caseType as CaseTransformType) || "camelCase"),
  }),
};

export const convertCaseToCaseCommand: CommandDefinition = {
  id: "textPowerTools.convertCaseToCase",
  cliName: "cmd-convert-case-to-case",
  title: "Convert Case to Case",
  category: "ChangeCase",
  kind: "transform",
  customView: "convertCase",
  keywords: [
    "case",
    "convert",
    "identifier",
    "selective",
    "camel",
    "pascal",
    "snake",
    "kebab",
    "constant",
    "dot",
    "pascal_snake",
    "code",
  ],
  parameters: [
    {
      name: "fromCase",
      label: "From Case",
      type: "select",
      defaultValue: "snakeCase",
      inline: false,
      options: SELECTIVE_CASE_PARAM_OPTIONS,
    },
    {
      name: "toCase",
      label: "To Case",
      type: "select",
      defaultValue: "camelCase",
      inline: false,
      options: SELECTIVE_CASE_PARAM_OPTIONS,
    },
  ],
  execute: (ctx) => ({
    output: convertCaseToCase(
      ctx.input,
      parseSelectiveCase(ctx.params.fromCase, "snakeCase"),
      parseSelectiveCase(ctx.params.toCase, "camelCase"),
    ),
  }),
};

export const slugifyCommand: CommandDefinition = {
  id: "textPowerTools.slugify",
  cliName: "cmd-slugify",
  title: "Slugify",
  category: "ChangeCase",
  kind: "transform",
  keywords: ["slug", "url", "kebab"],
  execute: (ctx) => ({ output: transformTextLines(ctx.input, "slugify") }),
};

export const separateWordsCommand: CommandDefinition = {
  id: "textPowerTools.separateWords",
  cliName: "cmd-separate-words",
  title: "Separate Words",
  category: "ChangeCase",
  kind: "transform",
  customView: "optionList",
  keywords: ["split", "words", "space", "slash", "backslash", "path"],
  parameters: [
    {
      name: "separator",
      label: "Separator",
      type: "select",
      defaultValue: "space",
      requireInlineSelection: true,
      options: [
        { title: "Spaces", value: "space" },
        { title: "Forward slashes (/)", value: "forwardSlash" },
        { title: "Backslashes (\\)", value: "backslash" },
      ],
    },
  ],
  execute: (ctx) => {
    const sep = ctx.params.separator || "space";
    const type: CaseTransformType =
      sep === "forwardSlash"
        ? "separateWithForwardSlashes"
        : sep === "backslash"
          ? "separateWithBackslashes"
          : "separateWithSpaces";
    return { output: changeCaseLines(ctx.input, type) };
  },
};

export const reverseTextCommand: CommandDefinition = {
  id: "textPowerTools.reverseText",
  cliName: "cmd-reverse-text",
  title: "Reverse Text",
  category: "ChangeCase",
  kind: "transform",
  keywords: ["reverse", "flip", "backwards"],
  execute: (ctx) => ({ output: transformTextLines(ctx.input, "reverse") }),
};

export const repeatTextCommand: CommandDefinition = {
  id: "textPowerTools.repeatText",
  cliName: "cmd-repeat-text",
  lineBased: false,
  title: "Repeat Text",
  category: "ChangeCase",
  kind: "transform",
  keywords: ["duplicate", "repeat", "double", "multiply"],
  parameters: [
    { name: "repeatCount", label: "Repeat Count (≥ 2)", type: "number", defaultValue: "2", required: false },
  ],
  execute: (ctx) => ({ output: repeatText(ctx.input, parseIntParam(ctx.params.repeatCount, 2, "Repeat count")) }),
};

export const CASE_COMMANDS: CommandDefinition[] = [
  changeCaseCommand,
  convertCaseToCaseCommand,
  slugifyCommand,
  separateWordsCommand,
  reverseTextCommand,
  repeatTextCommand,
];
