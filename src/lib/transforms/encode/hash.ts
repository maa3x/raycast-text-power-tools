import { createHash, randomBytes } from "node:crypto";
import { parseCount } from "../../params";
import { joinLines } from "../../types";
import { mapEachLinePreserveEol } from "./shared";

export type HashAlgorithm = "md5" | "sha1" | "sha224" | "sha256" | "sha384" | "sha512";
export type HashMode = "whole" | "eachLine" | "random";

export function hashText(input: string, algorithm: HashAlgorithm, mode: HashMode, rawCount?: string): string {
  if (mode === "random") {
    const count = parseCount(rawCount, 5);
    const lines: string[] = [];
    for (let i = 0; i < count; i++) {
      lines.push(createHash(algorithm).update(randomBytes(32)).digest("hex"));
    }
    return joinLines(lines);
  }
  if (mode === "eachLine") {
    return mapEachLinePreserveEol(input, (line) => createHash(algorithm).update(line, "utf8").digest("hex"));
  }
  return createHash(algorithm).update(input, "utf8").digest("hex");
}
