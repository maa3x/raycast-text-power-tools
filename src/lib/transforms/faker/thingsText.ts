import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { normalizeCount } from "../../params";
import { TransformSettings, joinLines } from "../../types";
import { generateLoremIpsum } from "../generateLorem";

export type FakeThingsTextField =
  "color" | "food" | "animal" | "word" | "sentence" | "paragraph" | "loremSentence" | "loremParagraph";

export interface FakeThingsTextOptions {
  maxChars?: number;
}

function trimToWordBoundary(text: string, maxChars: number): string {
  if (maxChars <= 0 || text.length <= maxChars) {
    return text;
  }
  const slice = text.slice(0, maxChars);
  if (/\s/.test(text[maxChars])) {
    return slice.trimEnd();
  }
  const lastSpace = slice.search(/\s\S*$/);
  if (lastSpace <= 0) {
    return "";
  }
  return slice.slice(0, lastSpace).trimEnd();
}

export function generateFakeThingsText(
  field: FakeThingsTextField,
  count: number,
  settings: TransformSettings,
  options: FakeThingsTextOptions = {},
): string {
  const maxChars = options.maxChars ?? 0;
  if (!Number.isInteger(maxChars) || maxChars < 0) {
    throw new Error("Max Characters must be a non-negative integer.");
  }

  let output: string;
  if (field === "loremSentence") {
    output = generateLoremIpsum("sentence", count, settings);
  } else if (field === "loremParagraph") {
    output = generateLoremIpsum("paragraph", count, settings);
  } else {
    const n = normalizeCount(count);
    if (field === "paragraph") {
      output = Array.from({ length: n }, () => fakerEN.lorem.paragraph()).join("\n\n");
    } else {
      output = joinLines(
        Array.from({ length: n }, () => {
          switch (field) {
            case "color":
              return fakerEN.color.human();
            case "food":
              return fakerEN.food.dish();
            case "animal":
              return fakerEN.animal.type();
            case "word":
              if (maxChars > 0) {
                try {
                  return fakerEN.word.sample({ length: { min: 1, max: maxChars }, strategy: "closest" });
                } catch {
                  return fakerEN.word.sample();
                }
              }
              return fakerEN.word.sample();
            case "sentence":
              return fakerEN.lorem.sentence();
            default:
              throw new Error(`Unknown things/text field: "${String(field)}".`);
          }
        }),
      );
    }
  }

  return maxChars > 0 ? trimToWordBoundary(output, maxChars) : output;
}
