import { MarkdownToolMode, transformMarkdown } from "../../transforms/markdownTools";
import { CommandDefinition } from "../../types";

const MARKDOWN_TOOL_MODES: readonly MarkdownToolMode[] = [
  "mdToHtml",
  "htmlToMd",
  "stripMarkdown",
  "extractLinks",
  "extractCodeBlocks",
];

function parseMarkdownToolMode(raw: string | undefined): MarkdownToolMode {
  if (raw && (MARKDOWN_TOOL_MODES as readonly string[]).includes(raw)) {
    return raw as MarkdownToolMode;
  }
  return "mdToHtml";
}

export const markdownToolsCommand: CommandDefinition = {
  id: "textPowerTools.markdownTools",
  cliName: "cmd-markdown-tools",
  title: "Markdown Tools",
  category: "Convert",
  kind: "transform",
  lineBased: false,
  customView: "optionList",
  keywords: ["markdown", "md", "html", "strip", "links", "code", "blocks", "extract", "convert"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "mdToHtml",
      options: [
        { title: "Markdown → HTML", value: "mdToHtml" },
        { title: "HTML → Markdown", value: "htmlToMd" },
        { title: "Strip Markdown (Plain Text)", value: "stripMarkdown" },
        { title: "Extract Links", value: "extractLinks" },
        { title: "Extract Code Blocks", value: "extractCodeBlocks" },
      ],
    },
  ],
  execute: (ctx) => transformMarkdown(ctx.input, parseMarkdownToolMode(ctx.params.mode)),
};
