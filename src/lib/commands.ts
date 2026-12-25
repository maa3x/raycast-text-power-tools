import { DATA_OPERATION_COMMANDS } from "./registry/dataOps";
import { TEXT_OPERATION_COMMANDS } from "./registry/textOps";
import { CommandCategoryId, CommandDefinition } from "./types";

export const ALL_COMMANDS: CommandDefinition[] = [
  ...TEXT_OPERATION_COMMANDS,
  ...DATA_OPERATION_COMMANDS,
];

export const COMMAND_MAP: Map<string, CommandDefinition> = new Map(
  ALL_COMMANDS.map((cmd) => [cmd.id, cmd]),
);

export function getCommandsByCategories(categories: CommandCategoryId[]): CommandDefinition[] {
  const allowed = new Set(categories);
  return ALL_COMMANDS.filter((cmd) => allowed.has(cmd.category));
}
