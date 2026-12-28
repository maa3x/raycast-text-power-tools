import { createHash, randomBytes } from "node:crypto";
import { parseCount } from "../../params";
import { joinLines } from "../../types";
import { mapEachLinePreserveEol } from "./shared";

export type HashAlgorithm = "md5" | "sha1" | "sha224" | "sha256" | "sha384" | "sha512";
export type HashMode = "whole" | "eachLine" | "random";
export type HashOutputFormat = "hexLower" | "hexUpper" | "base64";

function formatDigest(hash: ReturnType<typeof createHash>, outputFormat: HashOutputFormat): string {
  switch (outputFormat) {
    case "hexUpper":
      return hash.digest("hex").toUpperCase();
    case "base64":
      return hash.digest("base64");
    case "hexLower":
    default:
      return hash.digest("hex");
  }
}

export function hashText(
  input: string,
  algorithm: HashAlgorithm,
  mode: HashMode,
  rawCount?: string,
  outputFormat: HashOutputFormat = "hexLower",
): string {
  if (mode === "random") {
    const count = parseCount(rawCount, 5);
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      lines.push(formatDigest(createHash(algorithm).update(randomBytes(32)), outputFormat));
    }
    return joinLines(lines);
  }
  if (mode === "eachLine") {
    return mapEachLinePreserveEol(input, (line) =>
      formatDigest(createHash(algorithm).update(line, "utf8"), outputFormat),
    );
  }
  return formatDigest(createHash(algorithm).update(input, "utf8"), outputFormat);
}
