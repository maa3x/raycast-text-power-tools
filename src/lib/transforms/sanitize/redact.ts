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

export function redactObfuscate(
  input: string,
  mode: RedactObfuscateMode,
  replacement = "[REDACTED]",
  consistent = false,
): string {
  const createLabeler = (prefix: "EMAIL" | "IP" | "URL", caseInsensitive: boolean) => {
    const map = new Map<string, string>();
    return (value: string): string => {
      const key = caseInsensitive ? value.toLowerCase() : value;
      const existing = map.get(key);
      if (existing) {
        return existing;
      }
      const label = `[${prefix}_${map.size + 1}]`;
      map.set(key, label);
      return label;
    };
  };

  switch (mode) {
    case "redactUrl": {
      const labelUrl = consistent ? createLabeler("URL", false) : undefined;
      return input.replace(new RegExp(URL_REGEX_SOURCE, "gi"), (raw) => {
        const clean = trimTrailingUrlPunctuation(raw);
        const token = labelUrl ? labelUrl(clean) : replacement;
        return `${token}${raw.slice(clean.length)}`;
      });
    }
    case "redactEmail": {
      const labelEmail = consistent ? createLabeler("EMAIL", true) : undefined;
      return input.replace(new RegExp(EMAIL_REGEX_SOURCE, "g"), (match) =>
        labelEmail ? labelEmail(match) : replacement,
      );
    }
    case "redactIp": {
      const labelIp = consistent ? createLabeler("IP", true) : undefined;
      return input.replace(new RegExp(IP_REGEX_SOURCE, "g"), (match) => (labelIp ? labelIp(match) : replacement));
    }
    case "redactAll": {
      const labelUrl = consistent ? createLabeler("URL", false) : undefined;
      const labelEmail = consistent ? createLabeler("EMAIL", true) : undefined;
      const labelIp = consistent ? createLabeler("IP", true) : undefined;
      const combined = new RegExp(`(${URL_REGEX_SOURCE})|(${EMAIL_REGEX_SOURCE})|(${IP_REGEX_SOURCE})`, "gi");
      return input.replace(combined, (full, urlMatch?: string, emailMatch?: string) => {
        if (urlMatch !== undefined) {
          const clean = trimTrailingUrlPunctuation(urlMatch);
          const token = labelUrl ? labelUrl(clean) : replacement;
          return `${token}${urlMatch.slice(clean.length)}`;
        }
        if (emailMatch !== undefined) {
          return labelEmail ? labelEmail(emailMatch) : replacement;
        }
        return labelIp ? labelIp(full) : replacement;
      });
    }
    case "obfuscateWords": {
      const cache = consistent ? new Map<string, string>() : undefined;
      return input.replace(/[\p{L}\p{N}]+/gu, (word) => {
        if (cache) {
          const existing = cache.get(word);
          if (existing !== undefined) {
            return existing;
          }
          const obf = randomAlphanumeric(countGraphemes(word));
          cache.set(word, obf);
          return obf;
        }
        return randomAlphanumeric(countGraphemes(word));
      });
    }
    case "obfuscateChars": {
      const cache = consistent ? new Map<string, string>() : undefined;
      return input.replace(/\S+/gu, (chunk) => {
        if (cache) {
          const existing = cache.get(chunk);
          if (existing !== undefined) {
            return existing;
          }
          const obf = randomAlphanumeric(countGraphemes(chunk));
          cache.set(chunk, obf);
          return obf;
        }
        return randomAlphanumeric(countGraphemes(chunk));
      });
    }
  }
}
