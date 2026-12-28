import { randomInt } from "node:crypto";
import { countGraphemes } from "../../text";
import { EMAIL_REGEX_SOURCE, IP_REGEX_SOURCE, URL_REGEX_SOURCE, trimTrailingUrlPunctuation } from "../extractShared";

const ALPHANUMERIC_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

export type RedactObfuscateMode =
  "redactAll" | "redactEmail" | "redactIp" | "redactUrl" | "obfuscateWords" | "obfuscateChars";

function randomAlphanumeric(length: number): string {
  let result = "";
  for (let i = 0; i < length; i++) {
    result += ALPHANUMERIC_CHARS[randomInt(0, ALPHANUMERIC_CHARS.length)];
  }
  return result;
}

export function redactObfuscate(input: string, mode: RedactObfuscateMode, replacement = "[REDACTED]"): string {
  switch (mode) {
    case "redactUrl":
      return input.replace(new RegExp(URL_REGEX_SOURCE, "gi"), (raw) => {
        const clean = trimTrailingUrlPunctuation(raw);
        return `${replacement}${raw.slice(clean.length)}`;
      });
    case "redactEmail":
      return input.replace(new RegExp(EMAIL_REGEX_SOURCE, "g"), replacement);
    case "redactIp":
      return input.replace(new RegExp(IP_REGEX_SOURCE, "g"), replacement);
    case "redactAll": {
      const combined = new RegExp(`(${URL_REGEX_SOURCE})|(${EMAIL_REGEX_SOURCE})|(${IP_REGEX_SOURCE})`, "gi");
      return input.replace(combined, (full, urlMatch?: string) => {
        if (urlMatch !== undefined) {
          const clean = trimTrailingUrlPunctuation(urlMatch);
          return `${replacement}${urlMatch.slice(clean.length)}`;
        }
        return replacement;
      });
    }
    case "obfuscateWords":
      return input.replace(/[\p{L}\p{N}]+/gu, (word) => randomAlphanumeric(countGraphemes(word)));
    case "obfuscateChars":
      return input.replace(/\S+/gu, (chunk) => randomAlphanumeric(countGraphemes(chunk)));
  }
}
