import {
  Options,
  camelCase,
  constantCase,
  dotCase,
  kebabCase,
  pascalCase,
  pascalSnakeCase,
  sentenceCase,
  snakeCase,
} from "change-case";
import { titleCase } from "title-case";
import { joinLines, splitLinesPreserveEmpty } from "../../types";
import { splitWords, splitWordsPreservePunctuation } from "./shared";

const CHANGE_CASE_OPTIONS: Options = {
  split: splitWords,
};

const PRESERVE_PUNCTUATIONS_CHANGE_CASE_OPTIONS: Options = {
  split: splitWordsPreservePunctuation,
};

function toSpongeCase(input: string): string {
  let result = "";
  for (const ch of input) {
    result += Math.random() >= 0.5 ? ch.toLocaleUpperCase() : ch.toLocaleLowerCase();
  }
  return result;
}

function toSwapCase(input: string): string {
  let result = "";
  for (const ch of input) {
    const lower = ch.toLocaleLowerCase();
    result += ch === lower ? ch.toLocaleUpperCase() : lower;
  }
  return result;
}

export type CaseTransformType =
  | "camelCase"
  | "pascalCase"
  | "snakeCase"
  | "dashCase"
  | "constantCase"
  | "dotCase"
  | "pascalSnakeCase"
  | "titleCase"
  | "sentenceCase"
  | "lowerCase"
  | "upperCase"
  | "spongeCase"
  | "swapCase"
  | "separateWithSpaces"
  | "separateWithForwardSlashes"
  | "separateWithBackslashes";

export function changeCaseLines(input: string, type: CaseTransformType, exceptions = ""): string {
  const keep = new Map(
    exceptions
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean)
      .map((word) => [word.toLowerCase(), word]),
  );
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      switch (type) {
        case "camelCase":
          return camelCase(line, CHANGE_CASE_OPTIONS);
        case "pascalCase":
          return pascalCase(line, CHANGE_CASE_OPTIONS);
        case "snakeCase":
          return snakeCase(line, CHANGE_CASE_OPTIONS);
        case "dashCase":
          return kebabCase(line, CHANGE_CASE_OPTIONS);
        case "constantCase":
          return constantCase(line, CHANGE_CASE_OPTIONS);
        case "dotCase":
          return dotCase(line, CHANGE_CASE_OPTIONS);
        case "pascalSnakeCase":
          return pascalSnakeCase(line, CHANGE_CASE_OPTIONS);
        case "titleCase":
          return keep.size
            ? titleCase(line).replace(/[\p{L}\p{N}]+/gu, (word) => keep.get(word.toLowerCase()) ?? word)
            : titleCase(line);
        case "sentenceCase":
          return sentenceCase(line, PRESERVE_PUNCTUATIONS_CHANGE_CASE_OPTIONS);
        case "lowerCase":
          return line.toLocaleLowerCase();
        case "upperCase":
          return line.toLocaleUpperCase();
        case "spongeCase":
          return toSpongeCase(line);
        case "swapCase":
          return toSwapCase(line);
        case "separateWithSpaces":
          return splitWords(line).join(" ");
        case "separateWithForwardSlashes":
          return splitWords(line).join("/");
        case "separateWithBackslashes":
          return splitWords(line).join("\\");
      }
    }),
  );
}
