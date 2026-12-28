import { faker as fakerEN } from "@faker-js/faker/locale/en";
import { normalizeCount } from "../../params";
import { TransformSettings, joinLines } from "../../types";
import { generateLoremIpsum } from "../generateLorem";

export type FakeThingsTextField =
  "color" | "food" | "animal" | "word" | "sentence" | "paragraph" | "loremSentence" | "loremParagraph";

export function generateFakeThingsText(field: FakeThingsTextField, count: number, settings: TransformSettings): string {
  if (field === "loremSentence") {
    return generateLoremIpsum("sentence", count, settings);
  }
  if (field === "loremParagraph") {
    return generateLoremIpsum("paragraph", count, settings);
  }
  const n = normalizeCount(count);
  if (field === "paragraph") {
    return Array.from({ length: n }, () => fakerEN.lorem.paragraph()).join("\n\n");
  }
  return joinLines(
    Array.from({ length: n }, () => {
      switch (field) {
        case "color":
          return fakerEN.color.human();
        case "food":
          return fakerEN.food.dish();
        case "animal":
          return fakerEN.animal.type();
        case "word":
          return fakerEN.word.sample();
        case "sentence":
          return fakerEN.lorem.sentence();
        default:
          throw new Error(`Unknown things/text field: "${String(field)}".`);
      }
    }),
  );
}
