import { spreadPaste } from "../transforms/generateCore";
import { CommandDefinition } from "../types";

export const pasteTextSlotCommand: CommandDefinition = {
  id: "textPowerTools.pasteTextSlot",
  cliName: "cmd-paste-text-slot",
  title: "Paste Text Slot",
  category: "TextSlots",
  kind: "pasteSlot",
  customView: "textSlots",
  keywords: ["slot", "paste", "snippet", "clipboard"],
  parameters: [
    {
      name: "slot",
      label: "Slot",
      type: "select",
      defaultValue: "1",
      requireInlineSelection: true,
      options: [1, 2, 3, 4, 5].map((n) => ({ title: `Slot ${n}`, value: String(n) })),
    },
  ],
};

export const setTextSlotCommand: CommandDefinition = {
  id: "textPowerTools.setTextSlot",
  cliName: "cmd-set-text-slot",
  title: "Set Text Slot",
  category: "TextSlots",
  kind: "setSlot",
  customView: "textSlots",
  keywords: ["slot", "save", "store", "snippet"],
  parameters: [
    {
      name: "slot",
      label: "Slot",
      type: "select",
      defaultValue: "1",
      requireInlineSelection: true,
      options: [1, 2, 3, 4, 5].map((n) => ({ title: `Slot ${n}`, value: String(n) })),
    },
    { name: "content", label: "Content (blank = selection)", type: "text", required: false },
  ],
};

export const spreadPasteCommand: CommandDefinition = {
  id: "textPowerTools.spreadPaste",
  cliName: "cmd-spread-paste",
  title: "Spread Paste from Clipboard",
  category: "TextSlots",
  kind: "transform",
  lineBased: true,
  customView: "optionList",
  keywords: ["spread", "paste", "clipboard", "lines"],
  parameters: [
    {
      name: "mode",
      label: "Mode",
      type: "select",
      defaultValue: "once",
      options: [
        { title: "Once", value: "once" },
        { title: "Repeat", value: "repeat" },
      ],
    },
    {
      name: "emptyLines",
      label: "Empty Lines",
      type: "select",
      defaultValue: "include",
      options: [
        { title: "Include empty lines", value: "include" },
        { title: "Skip empty lines", value: "skip" },
      ],
    },
  ],
  execute: (ctx) => ({
    output: spreadPaste(ctx.input, ctx.clipboard, {
      repeat: ctx.params.mode === "repeat",
      skipEmpty: ctx.params.emptyLines === "skip",
    }),
  }),
};

export const SLOT_COMMANDS: CommandDefinition[] = [pasteTextSlotCommand, setTextSlotCommand, spreadPasteCommand];
