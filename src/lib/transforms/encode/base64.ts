import { decodeBase64Strict, mapEachLinePreserveEol } from "./shared";

function wrapBase64(encoded: string, lineWidth: number): string {
  if (lineWidth <= 0 || encoded.length <= lineWidth) {
    return encoded;
  }
  const chunks: string[] = [];
  for (let i = 0; i < encoded.length; i += lineWidth) {
    chunks.push(encoded.slice(i, i + lineWidth));
  }
  return chunks.join("\n");
}

export function transformBase64(
  input: string,
  direction: "encode" | "decode",
  onEachLine: boolean,
  lineWidth = 0,
): string {
  if (!Number.isInteger(lineWidth) || lineWidth < 0) {
    throw new Error("Line width must be 0 or a positive integer.");
  }
  const fn =
    direction === "encode"
      ? (text: string) => wrapBase64(Buffer.from(text, "utf8").toString("base64"), lineWidth)
      : (text: string) => decodeBase64Strict(text, true);
  if (!onEachLine) {
    return fn(input);
  }
  return mapEachLinePreserveEol(input, fn);
}
