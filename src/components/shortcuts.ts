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
export const useAsInputShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "u" },
  Windows: { modifiers: ["ctrl", "shift"], key: "u" },
};
export const togglePreviewShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "p" },
  Windows: { modifiers: ["ctrl", "shift"], key: "p" },
};
export const toggleDiffShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "d" },
  Windows: { modifiers: ["ctrl"], key: "d" },
};
export const resetShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "r" },
  Windows: { modifiers: ["ctrl", "shift"], key: "r" },
};
export const resetOptionListShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "opt"], key: "r" },
  Windows: { modifiers: ["ctrl", "alt"], key: "r" },
};
export const regenerateShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "r" },
  Windows: { modifiers: ["ctrl", "shift"], key: "r" },
};
export const replaceShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "r" },
  Windows: { modifiers: ["ctrl", "shift"], key: "r" },
};
export const undoChainShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "z" },
  Windows: { modifiers: ["ctrl", "shift"], key: "z" },
};
export const repeatLastShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "l" },
  Windows: { modifiers: ["ctrl", "shift"], key: "l" },
};
export const favoriteShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "f" },
  Windows: { modifiers: ["ctrl", "shift"], key: "f" },
};
export const recentOutputsShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "h" },
  Windows: { modifiers: ["ctrl", "shift"], key: "h" },
};
export const syntaxHighlightShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "l" },
  Windows: { modifiers: ["ctrl"], key: "l" },
};
export const editPipelineShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "e" },
  Windows: { modifiers: ["ctrl", "shift"], key: "e" },
};
export const duplicatePipelineShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "d" },
  Windows: { modifiers: ["ctrl", "shift"], key: "d" },
};

export interface ShortcutAvailabilityContext {
  requiresSigningKey?: boolean;
  copyOnly?: boolean;
  copyTarget?: boolean;
  missingRequired?: boolean;
  hasInput?: boolean;
  isTransform?: boolean;
}

export interface ShortcutAvailability {
  canPreview: boolean;
  canPaste: boolean;
  canCopy: boolean;
  canUseAsInput: boolean;
}

/**
 * Shared eligibility rules for result/option actions across the seven Raycast views.
 * Preview stays available for copy-only results, while paste is disabled for copy-only,
 * copy-target, missing-required, and signing-key-gated operations.
 */
export function getShortcutAvailability(context: ShortcutAvailabilityContext = {}): ShortcutAvailability {
  const base = !context.requiresSigningKey && !context.missingRequired;
  const inputReady = !context.isTransform || context.hasInput !== false;
  const canPaste = base && inputReady && !context.copyOnly && !context.copyTarget;
  const canCopy = base && inputReady;
  const canPreview = base && !context.copyOnly;
  const canUseAsInput = base && inputReady && !context.copyOnly;
  return { canPreview, canPaste, canCopy, canUseAsInput };
}
