import * as cc from "change-case";
import { titleCase } from "title-case";
import { segmentGraphemes, splitIntoWords } from "../text";
import { joinLines, splitLinesPreserveEmpty } from "../types";

const LATIN_REPLACEMENTS: Record<string, string> = {
  ł: "l",
  Ł: "L",
  đ: "d",
  Đ: "D",
  ø: "o",
  Ø: "O",
  ß: "ss",
  æ: "ae",
  Æ: "AE",
  œ: "oe",
  Œ: "OE",
};

function latinizeText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[łŁđĐøØßæÆœŒ]/g, (ch) => LATIN_REPLACEMENTS[ch] ?? ch);
}

function slugifyText(input: string): string {
  return latinizeText(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function reverseGraphemes(input: string): string {
  return segmentGraphemes(input).reverse().join("");
}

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

function splitWords(input: string): string[] {
  return splitIntoWords(input, /[^\p{L}\p{N}]+/gu);
}

function splitWordsPreservePunctuation(input: string): string[] {
  return splitIntoWords(input, /[^\p{L}\p{P}\p{N}]+/gu);
}

const CHANGE_CASE_OPTIONS: cc.Options = {
  split: splitWords,
};

const PRESERVE_PUNCTUATIONS_CHANGE_CASE_OPTIONS: cc.Options = {
  split: splitWordsPreservePunctuation,
};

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

export function changeCaseLines(input: string, type: CaseTransformType): string {
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      switch (type) {
        case "camelCase":
          return cc.camelCase(line, CHANGE_CASE_OPTIONS);
        case "pascalCase":
          return cc.pascalCase(line, CHANGE_CASE_OPTIONS);
        case "snakeCase":
          return cc.snakeCase(line, CHANGE_CASE_OPTIONS);
        case "dashCase":
          return cc.kebabCase(line, CHANGE_CASE_OPTIONS);
        case "constantCase":
          return cc.constantCase(line, CHANGE_CASE_OPTIONS);
        case "dotCase":
          return cc.dotCase(line, CHANGE_CASE_OPTIONS);
        case "pascalSnakeCase":
          return cc.pascalSnakeCase(line, CHANGE_CASE_OPTIONS);
        case "titleCase":
          return titleCase(line);
        case "sentenceCase":
          return cc.sentenceCase(line, PRESERVE_PUNCTUATIONS_CHANGE_CASE_OPTIONS);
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

export type SelectiveCaseType =
  "camelCase" | "pascalCase" | "snakeCase" | "kebabCase" | "constantCase" | "dotCase" | "pascalSnakeCase";

export const SELECTIVE_CASE_OPTIONS: ReadonlyArray<{ title: string; value: SelectiveCaseType; example: string }> = [
  { title: "snake_case", value: "snakeCase", example: "foo_bar" },
  { title: "camelCase", value: "camelCase", example: "fooBar" },
  { title: "PascalCase", value: "pascalCase", example: "FooBar" },
  { title: "kebab-case", value: "kebabCase", example: "foo-bar" },
  { title: "CONSTANT_CASE", value: "constantCase", example: "FOO_BAR" },
  { title: "dot.case", value: "dotCase", example: "foo.bar" },
  { title: "Pascal_Snake_Case", value: "pascalSnakeCase", example: "Foo_Bar" },
];

const SELECTIVE_CASE_MATCHERS: Record<SelectiveCaseType, { regex: RegExp; validate?: (token: string) => boolean }> = {
  snakeCase: {
    regex: /(?<![A-Za-z0-9_])[a-z][a-z0-9]*(?:_[a-z0-9]+)+(?![A-Za-z0-9_])/g,
  },
  constantCase: {
    regex: /(?<![A-Za-z0-9_])[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+(?![A-Za-z0-9_])/g,
  },
  pascalSnakeCase: {
    regex: /(?<![A-Za-z0-9_])[A-Z][a-z0-9]*(?:_[A-Z][a-z0-9]*)+(?![A-Za-z0-9_])/g,
    validate: (token) => /[a-z]/.test(token),
  },
  kebabCase: {
    regex: /(?<![A-Za-z0-9_-])[a-z][a-z0-9]*(?:-[a-z0-9]+)+(?![A-Za-z0-9_-])/g,
  },
  dotCase: {
    regex: /(?<![A-Za-z0-9_])(?<!\.)[a-z][a-z0-9]*(?:\.[a-z0-9]+)+(?![A-Za-z0-9_])(?!\.[A-Za-z0-9])/g,
  },
  camelCase: {
    regex: /(?<![A-Za-z0-9_])[a-z][a-z0-9]*[A-Z][A-Za-z0-9]*(?![A-Za-z0-9_])/g,
  },
  pascalCase: {
    regex: /(?<![A-Za-z0-9_])(?:[A-Z][a-z0-9]+[A-Z][A-Za-z0-9]*|[A-Z]{2,}[a-z]{2,}[A-Za-z0-9]*)(?![A-Za-z0-9_])/g,
  },
};

const URL_SPAN_REGEX = /https?:\/\/[^\s"'`<>()[\]{}]+|www\.[^\s"'`<>()[\]{}]+/gi;

function mapNonUrlSegments(line: string, onSegment: (segment: string) => string): string {
  const urlRegex = new RegExp(URL_SPAN_REGEX.source, URL_SPAN_REGEX.flags);
  let result = "";
  let lastIndex = 0;
  for (const match of line.matchAll(urlRegex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      result += onSegment(line.slice(lastIndex, start));
    }
    result += match[0];
    lastIndex = start + match[0].length;
  }
  if (lastIndex < line.length) {
    result += onSegment(line.slice(lastIndex));
  }
  return result;
}

export function detectSourceSelectiveCase(input: string, fallback: SelectiveCaseType = "snakeCase"): SelectiveCaseType {
  if (!input) {
    return fallback;
  }

  const nonUrlSegments: string[] = [];
  for (const line of splitLinesPreserveEmpty(input)) {
    if (!line) {
      continue;
    }
    mapNonUrlSegments(line, (segment) => {
      nonUrlSegments.push(segment);
      return segment;
    });
  }

  let bestCase: SelectiveCaseType = fallback;
  let bestCount = 0;

  for (const opt of SELECTIVE_CASE_OPTIONS) {
    const matcher = SELECTIVE_CASE_MATCHERS[opt.value];
    let count = 0;
    for (const segment of nonUrlSegments) {
      const regex = new RegExp(matcher.regex.source, matcher.regex.flags);
      for (const match of segment.matchAll(regex)) {
        const token = match[0];
        if (!matcher.validate || matcher.validate(token)) {
          count += 1;
        }
      }
    }
    if (count > bestCount) {
      bestCount = count;
      bestCase = opt.value;
    }
  }

  return bestCase;
}

function convertTokenToCase(token: string, toCase: SelectiveCaseType): string {
  switch (toCase) {
    case "camelCase":
      return cc.camelCase(token, CHANGE_CASE_OPTIONS);
    case "pascalCase":
      return cc.pascalCase(token, CHANGE_CASE_OPTIONS);
    case "snakeCase":
      return cc.snakeCase(token, CHANGE_CASE_OPTIONS);
    case "kebabCase":
      return cc.kebabCase(token, CHANGE_CASE_OPTIONS);
    case "constantCase":
      return cc.constantCase(token, CHANGE_CASE_OPTIONS);
    case "dotCase":
      return cc.dotCase(token, CHANGE_CASE_OPTIONS);
    case "pascalSnakeCase":
      return cc.pascalSnakeCase(token, CHANGE_CASE_OPTIONS);
  }
}

export function convertCaseToCase(input: string, fromCase: SelectiveCaseType, toCase: SelectiveCaseType): string {
  if (fromCase === toCase || !input) {
    return input;
  }
  const matcher = SELECTIVE_CASE_MATCHERS[fromCase];
  const replaceSegment = (segment: string): string => {
    const regex = new RegExp(matcher.regex.source, matcher.regex.flags);
    return segment.replace(regex, (token) => {
      if (matcher.validate && !matcher.validate(token)) {
        return token;
      }
      return convertTokenToCase(token, toCase);
    });
  };

  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      if (!line) {
        return line;
      }
      return mapNonUrlSegments(line, replaceSegment);
    }),
  );
}

export type TextTransformType = "reverse" | "latinize" | "slugify" | "nfc" | "nfd" | "nfkc" | "nfkd";

export function transformTextLines(input: string, type: TextTransformType): string {
  return joinLines(
    splitLinesPreserveEmpty(input).map((line) => {
      switch (type) {
        case "reverse":
          return reverseGraphemes(line);
        case "latinize":
          return latinizeText(line);
        case "slugify":
          return slugifyText(line);
        case "nfc":
          return line.normalize("NFC");
        case "nfd":
          return line.normalize("NFD");
        case "nfkc":
          return line.normalize("NFKC");
        case "nfkd":
          return line.normalize("NFKD");
      }
    }),
  );
}
