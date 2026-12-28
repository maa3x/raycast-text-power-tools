import { MAX_LOREM_COUNT, parseCount, parseIntParam } from "../../params";
import { FakeThingsTextField, generateFakeThingsText } from "../../transforms/faker/thingsText";
import { CommandDefinition } from "../../types";

export const generateFakeThingsTextCommand: CommandDefinition = {
  id: "textPowerTools.generateFakeThingsText",
  cliName: "cmd-generate-fake-things-text",
  title: "Generate Fake Things & Text",
  category: "Generate",
  kind: "generate",
  customView: "optionList",
  keywords: ["faker", "fake", "color", "food", "animal", "word", "sentence", "paragraph", "lorem", "ipsum"],
  parameters: [
    {
      name: "field",
      label: "Field",
      type: "select",
      defaultValue: "loremParagraph",
      requireInlineSelection: true,
      options: [
        { title: "Color", value: "color" },
        { title: "Food", value: "food" },
        { title: "Animal", value: "animal" },
        { title: "Word", value: "word" },
        { title: "Sentence", value: "sentence" },
        { title: "Paragraph", value: "paragraph" },
        { title: "Lorem Sentence", value: "loremSentence" },
        { title: "Lorem Paragraph", value: "loremParagraph" },
      ],
    },
    { name: "count", label: "Count", type: "number", defaultValue: "5", required: false },
    {
      name: "maxChars",
      label: "Max Characters (0 = unlimited)",
      type: "number",
      defaultValue: "0",
      required: false,
      inline: false,
    },
  ],
  execute: (ctx) => {
    const field = (ctx.params.field as FakeThingsTextField) || "loremParagraph";
    const max = field === "loremSentence" || field === "loremParagraph" ? MAX_LOREM_COUNT : undefined;
    const maxChars = parseIntParam(ctx.params.maxChars, 0, "Max Characters");
    return {
      output: generateFakeThingsText(field, parseCount(ctx.params.count, 5, max), ctx.settings, { maxChars }),
    };
  },
};
