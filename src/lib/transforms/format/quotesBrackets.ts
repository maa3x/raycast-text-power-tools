export type ToggleQuotesBracketsMode =
  | "quotesSingleDouble"
  | "quotesCycle"
  | "bracketsRoundSquare"
  | "bracketsSquareCurly"
  | "bracketsRoundCurly"
  | "bracketsAngle";

const BRACKET_MAPS: Record<
  Exclude<ToggleQuotesBracketsMode, "quotesSingleDouble" | "quotesCycle">,
  Record<string, string>
> = {
  bracketsRoundSquare: { "(": "[", ")": "]", "[": "(", "]": ")" },
  bracketsSquareCurly: { "[": "{", "]": "}", "{": "[", "}": "]" },
  bracketsRoundCurly: { "(": "{", ")": "}", "{": "(", "}": ")" },
  bracketsAngle: { "<": "[", ">": "]", "[": "<", "]": ">" },
};

const QUOTE_NEXT_MAP: Record<"quotesSingleDouble" | "quotesCycle", Record<string, string>> = {
  quotesSingleDouble: { "'": '"', '"': "'" },
  quotesCycle: { "'": '"', '"': "`", "`": "'" },
};

function findClosingQuote(text: string, openIndex: number, quoteChar: string, allowMultiline: boolean): number {
  for (let i = openIndex + 1; i < text.length; i++) {
    const ch = text[i];
    if (!allowMultiline && (ch === "\n" || ch === "\r")) {
      return -1;
    }
    if (ch === "\\") {
      i++;
      continue;
    }
    if (ch === quoteChar) {
      return i;
    }
  }
  return -1;
}

function transformQuotedBody(body: string, fromQuote: string, toQuote: string): string {
  let out = "";
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch === "\\" && i + 1 < body.length) {
      const next = body[i + 1];
      if (next === fromQuote) {
        out += fromQuote;
      } else {
        out += ch + next;
      }
      i++;
      continue;
    }
    if (ch === toQuote) {
      out += `\\${toQuote}`;
    } else {
      out += ch;
    }
  }
  return out;
}

function toggleQuotes(input: string, mode: "quotesSingleDouble" | "quotesCycle"): string {
  const nextMap = QUOTE_NEXT_MAP[mode];
  let out = "";
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (ch === "\\" && i + 1 < input.length) {
      out += ch + input[i + 1];
      i += 2;
      continue;
    }
    const targetQuote = nextMap[ch];
    if (targetQuote) {
      const allowMultiline = ch === "`";
      const closeIndex = findClosingQuote(input, i, ch, allowMultiline);
      if (closeIndex !== -1) {
        const body = input.slice(i + 1, closeIndex);
        out += targetQuote + transformQuotedBody(body, ch, targetQuote) + targetQuote;
        i = closeIndex + 1;
        continue;
      }
    }
    out += ch;
    i++;
  }
  return out;
}

export function toggleQuotesBrackets(input: string, mode: ToggleQuotesBracketsMode): string {
  if (mode === "quotesSingleDouble" || mode === "quotesCycle") {
    return toggleQuotes(input, mode);
  }
  const map = BRACKET_MAPS[mode];
  let out = "";
  for (const ch of input) {
    out += map[ch] ?? ch;
  }
  return out;
}
