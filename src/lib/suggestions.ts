const CSS_COLOR_FUNCTION_REGEX = /^(?:rgba?|hsla?)\(\s*[^)]+\s*\)$/i;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

// Recognition only inspects the active input. Never run converters to rank them.
export function suggestTools(input: string, pinned: ReadonlySet<string>): string[] {
  const text = input.slice(0, 16384).trim();
  if (!text) return [];
  let names: string[];
  if (/^[{[]/.test(text)) {
    if (input.length > 16384) return [];
    try {
      JSON.parse(text);
    } catch {
      return [];
    }
    names = ["prettifyMinify", "sortJsonKeys", "jsonTransform"];
  } else if (/^https?:\/\/[^\s]+$/i.test(text) && URL.canParse(text)) {
    names = ["parseUrl", "urlEncodeDecode"];
  } else if (/^#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/i.test(text) || CSS_COLOR_FUNCTION_REGEX.test(text)) {
    names = ["convertColor"];
  } else if (ISO_DATE_REGEX.test(text)) {
    names = ["convertDateTime", "relativeTime"];
  } else if (/^\d{10}(?:\d{3})?$/.test(text)) {
    names = ["convertDateTime", "relativeTime"];
  } else if (/\S[^\n]*\n[^\n]*\S/.test(text)) {
    names = ["deduplicateLines", "sortLines", "joinLines"];
  } else return [];
  return names
    .map((name) => "textPowerTools." + name)
    .filter((id) => !pinned.has(id))
    .slice(0, 3);
}
