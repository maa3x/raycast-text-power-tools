import { ExecutionResult, TransformSettings, joinLines, splitLinesPreserveEmpty } from "../types";

export type ExtractPatternType =
  "emails" | "urls" | "ips" | "numbers" | "dates" | "filepaths" | "mentions" | "hashtags";

const IPV4_OCTET = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_CORE = `${IPV4_OCTET}(?:\\.${IPV4_OCTET}){3}`;
const HEX_GROUP = "[0-9a-fA-F]{1,4}";
const IPV6_CORE = [
  `(?:${HEX_GROUP}:){6}${IPV4_CORE}`,
  `(?:${HEX_GROUP}:){1,4}:${IPV4_CORE}`,
  `::(?:[fF]{4}(?::0{1,4})?:)?${IPV4_CORE}`,
  `(?:${HEX_GROUP}:){7}${HEX_GROUP}`,
  `(?:${HEX_GROUP}:){1,6}:${HEX_GROUP}`,
  `(?:${HEX_GROUP}:){1,5}(?::${HEX_GROUP}){1,2}`,
  `(?:${HEX_GROUP}:){1,4}(?::${HEX_GROUP}){1,3}`,
  `(?:${HEX_GROUP}:){1,3}(?::${HEX_GROUP}){1,4}`,
  `(?:${HEX_GROUP}:){1,2}(?::${HEX_GROUP}){1,5}`,
  `${HEX_GROUP}:(?::${HEX_GROUP}){1,6}`,
  `(?:${HEX_GROUP}:){1,7}:`,
  `:(?::${HEX_GROUP}){1,7}`,
].join("|");

export const EMAIL_REGEX_SOURCE =
  "(?<![a-zA-Z0-9._%+-])[a-zA-Z0-9][a-zA-Z0-9._%+-]*@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\\.[a-zA-Z]{2,}\\b";

export const URL_REGEX_SOURCE = "(?:https?|ftp):\\/\\/[^\\s<>\"'`{}\\[\\]]+";

export const IP_REGEX_SOURCE = `(?:(?<![a-zA-Z0-9:])(?:${IPV6_CORE})(?![a-zA-Z0-9:])|(?<!\\d\\.|\\d)(?:${IPV4_CORE})(?!\\.\\d|\\d))`;

const NUMBER_REGEX_SOURCE =
  "(?<![a-zA-Z0-9_.])[-+]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:[eE][-+]?\\d+)?(?!\\.\\d|[a-zA-Z0-9_])";

const MONTH_NAME =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const DAY_NUM = "(?:0?[1-9]|[12]\\d|3[01])";
const MONTH_NUM = "(?:0?[1-9]|1[0-2])";
const DATE_REGEX_SOURCE = [
  `(?<![0-9])\\d{4}[-/]${MONTH_NUM}[-/]${DAY_NUM}(?![0-9])`,
  `\\b${MONTH_NAME}\\s+${DAY_NUM}(?:st|nd|rd|th)?,?\\s+\\d{4}\\b`,
  `(?<![0-9])${DAY_NUM}([-/])${DAY_NUM}\\1(?:\\d{4}|\\d{2})(?![0-9])`,
].join("|");

const FILEPATH_REGEX_SOURCE = [
  `(?<![a-zA-Z0-9])[a-zA-Z]:\\\\(?:[^\\s\\\\/:*?"<>|()\\[\\]{},;]+\\\\)*[^\\s\\\\/:*?"<>|()\\[\\]{},;]*`,
  `(?<![a-zA-Z0-9_/.-])(?:~/(?:[a-zA-Z0-9._-]+/)*|/(?:[a-zA-Z0-9._-]+/)+)[a-zA-Z0-9._-]*`,
].join("|");

const MENTION_REGEX_SOURCE = "(?<![a-zA-Z0-9._%+-])@[a-zA-Z0-9_](?:[a-zA-Z0-9_.-]*[a-zA-Z0-9_])?";

const HASHTAG_REGEX_SOURCE = "(?<![\\p{L}\\p{N}_&#])#[\\p{L}_][\\p{L}\\p{N}_]*";

export function trimTrailingUrlPunctuation(url: string): string {
  let end = url.length;
  while (end > 0) {
    const ch = url[end - 1];
    if (".,;:!?'".includes(ch)) {
      end--;
      continue;
    }
    if (ch === ")") {
      const slice = url.slice(0, end);
      const opens = (slice.match(/\(/g) || []).length;
      const closes = (slice.match(/\)/g) || []).length;
      if (closes > opens) {
        end--;
        continue;
      }
    }
    break;
  }
  return url.slice(0, end);
}

function trimTrailingSingleDot(value: string): string {
  if (value.endsWith(".") && !value.endsWith("..")) {
    return value.slice(0, -1);
  }
  return value;
}

function getPatternRegex(pattern: ExtractPatternType): RegExp {
  switch (pattern) {
    case "emails":
      return new RegExp(EMAIL_REGEX_SOURCE, "g");
    case "urls":
      return new RegExp(URL_REGEX_SOURCE, "gi");
    case "ips":
      return new RegExp(IP_REGEX_SOURCE, "g");
    case "numbers":
      return new RegExp(NUMBER_REGEX_SOURCE, "g");
    case "dates":
      return new RegExp(DATE_REGEX_SOURCE, "gi");
    case "filepaths":
      return new RegExp(FILEPATH_REGEX_SOURCE, "g");
    case "mentions":
      return new RegExp(MENTION_REGEX_SOURCE, "g");
    case "hashtags":
      return new RegExp(HASHTAG_REGEX_SOURCE, "gu");
  }
}

export function extractPatterns(input: string, pattern: ExtractPatternType, unique: boolean): ExecutionResult {
  if (!input) {
    return {
      output: "",
      message: unique ? "Extracted 0 unique match(es)" : "Extracted 0 match(es)",
    };
  }

  const regex = getPatternRegex(pattern);
  const rawMatches = input.match(regex) ?? [];
  const normalized = rawMatches.map((m) => {
    if (pattern === "urls") {
      return trimTrailingUrlPunctuation(m);
    }
    if (pattern === "filepaths") {
      return trimTrailingSingleDot(m);
    }
    return m;
  });

  const results = unique ? Array.from(new Set(normalized)) : normalized;
  return {
    output: joinLines(results),
    message: unique ? `Extracted ${results.length} unique match(es)` : `Extracted ${results.length} match(es)`,
  };
}

function applyMatchReplacement(match: RegExpExecArray, template: string): string {
  return template.replace(
    /\$([$&`']|<([^>]+)>|(\d\d?))/g,
    (token, expr: string, groupName?: string, digits?: string) => {
      if (expr === "$") {
        return "$";
      }
      if (expr === "&") {
        return match[0];
      }
      if (expr === "`") {
        return match.input.slice(0, match.index);
      }
      if (expr === "'") {
        return match.input.slice(match.index + match[0].length);
      }
      if (groupName !== undefined) {
        if (match.groups === undefined) {
          return token;
        }
        return match.groups[groupName] ?? "";
      }
      if (digits !== undefined) {
        const num = Number.parseInt(digits, 10);
        if (num >= 1 && num < match.length) {
          return match[num] ?? "";
        }
        if (digits.length === 2) {
          const first = Number.parseInt(digits[0], 10);
          if (first >= 1 && first < match.length) {
            return `${match[first] ?? ""}${digits[1]}`;
          }
        }
        return token;
      }
      return token;
    },
  );
}

export function extractInformation(
  input: string,
  filter: string,
  replacement: string,
  settings: TransformSettings,
): ExecutionResult {
  if (!filter) {
    throw new Error("Filter regular expression cannot be empty.");
  }
  if (!replacement) {
    throw new Error("Replacement rule cannot be empty.");
  }

  let regexObject: RegExp;
  try {
    regexObject = new RegExp(filter, settings.caseSensitiveFiltering ? undefined : "i");
  } catch (err) {
    throw new Error(`Invalid regular expression: ${err instanceof Error ? err.message : String(err)}`);
  }

  const resolvedReplacement = replacement.replace(/\\(\\|n)/g, (_m, ch: string) => (ch === "n" ? "\n" : "\\"));
  const lines = splitLinesPreserveEmpty(input);
  const results: string[] = [];

  for (const line of lines) {
    const match = regexObject.exec(line);
    if (match) {
      results.push(applyMatchReplacement(match, resolvedReplacement));
    }
  }

  return {
    output: joinLines(results),
    message: `Extracted ${results.length} item(s)`,
  };
}
