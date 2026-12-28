import { decode as decodeEntities, encode as encodeEntities } from "html-entities";
import { mapEachLinePreserveEol } from "./shared";

export type HtmlXmlEncodingType = "html" | "htmlNonAscii" | "htmlAllNamed" | "xml";

function encodeHtmlXmlSingle(text: string, type: HtmlXmlEncodingType): string {
  switch (type) {
    case "html":
      return encodeEntities(text, { level: "html5", mode: "specialChars" })
        .replace(/\r?\n/g, "&#10;")
        .replace(/\r/g, "&#13;");
    case "htmlNonAscii":
      return encodeEntities(text, { level: "html5", mode: "nonAsciiPrintable" })
        .replace(/\r?\n/g, "&#10;")
        .replace(/\r/g, "&#13;");
    case "htmlAllNamed":
      return encodeEntities(text, { level: "html5", mode: "extensive" })
        .replace(/\r?\n/g, "&#10;")
        .replace(/\r/g, "&#13;");
    case "xml":
      return encodeEntities(text, { level: "xml" }).replace(/\r?\n/g, "&#10;").replace(/\r/g, "&#13;");
  }
}

function decodeHtmlXmlSingle(text: string, type: HtmlXmlEncodingType): string {
  if (type === "xml") {
    return decodeEntities(text, { level: "xml" });
  }
  return decodeEntities(text, { level: "html5" });
}

export function transformHtmlXmlEntities(
  input: string,
  type: HtmlXmlEncodingType,
  direction: "encode" | "decode",
  onEachLine: boolean,
): string {
  const fn = direction === "encode" ? encodeHtmlXmlSingle : decodeHtmlXmlSingle;
  if (!onEachLine) {
    return fn(input, type);
  }
  return mapEachLinePreserveEol(input, (line) => fn(line, type));
}
