import { Keyboard } from "@raycast/api";

export const viewShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "return" },
  Windows: { modifiers: ["ctrl"], key: "return" },
};
export const pasteShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "return" },
  Windows: { modifiers: ["ctrl", "shift"], key: "return" },
};
export const configureShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "g" },
  Windows: { modifiers: ["ctrl"], key: "g" },
};
