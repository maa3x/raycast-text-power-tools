import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { normalizeCount } from "../../params";
import { joinLines } from "../../types";

export type FakeInternetField = "ipv4" | "ipv6" | "domain" | "email" | "username" | "filepath" | "url";

export interface FakeInternetOptions {
  emailDomain?: string;
}

export function generateFakeInternet(
  field: FakeInternetField,
  count: number,
  options: FakeInternetOptions = {},
): string {
  const n = normalizeCount(count);
  const cleanedDomain = (options.emailDomain ?? "").trim().replace(/^@+/, "").trim();
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "ipv4":
          return fakerEN.internet.ipv4();
        case "ipv6":
          return fakerEN.internet.ipv6();
        case "domain":
          return fakerEN.internet.domainName();
        case "email":
          return cleanedDomain
            ? fakerEN.internet.email({ provider: cleanedDomain })
            : fakerEN.internet.email();
        case "username":
          return fakerEN.internet.username();
        case "filepath":
          return fakerEN.system.filePath();
        case "url":
          return fakerEN.internet.url();
        default:
          throw new Error(`Unknown internet field: "${String(field)}".`);
      }
    }),
  );
}
