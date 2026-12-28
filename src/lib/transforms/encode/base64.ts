import { decodeBase64Strict, mapEachLinePreserveEol } from "./shared";

export function transformBase64(input: string, direction: "encode" | "decode", onEachLine: boolean): string {
  const fn =
    direction === "encode"
      ? (text: string) => Buffer.from(text, "utf8").toString("base64")
      : (text: string) => decodeBase64Strict(text, true);
  if (!onEachLine) {
    return fn(input);
  }
  return mapEachLinePreserveEol(input, fn);
}
