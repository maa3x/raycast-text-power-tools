import { CaseTransformType, changeCaseLines } from "../../transforms/case/changeCase";
import { CommandDefinition } from "../../types";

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
    { name: "exceptions", label: "Title Case Exceptions", type: "text", placeholder: "iOS, API", inline: false },
  ],
  execute: (ctx) => ({
    output: changeCaseLines(
      ctx.input,
      (ctx.params.caseType as CaseTransformType) || "camelCase",
      ctx.params.exceptions,
    ),
  }),
};
