import { dump as yamlDump, load as yamlLoad } from "js-yaml";

export type JsonYamlDirection = "jsonToYaml" | "yamlToJson";

export function convertJsonYaml(input: string, direction: JsonYamlDirection, indent: number): string {
  if (input.trim() === "") {
    return "";
  }
  const safeIndent = indent === 4 ? 4 : 2;
  if (direction === "jsonToYaml") {
    let parsed: unknown;
    try {
      parsed = JSON.parse(input);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Invalid JSON input: ${message}`);
    }
    return yamlDump(parsed, { indent: safeIndent, noRefs: true, lineWidth: -1 });
  }

  let parsed: unknown;
  try {
    parsed = yamlLoad(input);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Invalid YAML input: ${message}`);
  }
  return JSON.stringify(parsed, null, safeIndent);
}
