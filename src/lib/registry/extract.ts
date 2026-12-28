import { CommandDefinition } from "../types";
import { extractInformationCommand } from "./extract/extractInformation";
import { extractPatternsCommand } from "./extract/extractPatterns";
import { regexTesterCommand } from "./extract/regexTester";

export { extractInformationCommand, extractPatternsCommand, regexTesterCommand };

export const EXTRACT_COMMANDS: CommandDefinition[] = [
  extractInformationCommand,
  extractPatternsCommand,
  regexTesterCommand,
];
