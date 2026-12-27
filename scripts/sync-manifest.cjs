const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const REGISTRY_DIR = path.join(SRC_DIR, "lib", "registry");
const ASSETS_DIR = path.join(ROOT, "assets");
const PACKAGE_JSON_PATH = path.join(ROOT, "package.json");

require(path.join(ROOT, "tests", "ts-hook.cjs"));

const { ALL_COMMANDS } = require(path.join(SRC_DIR, "lib", "commands.ts"));
const { COMMAND_ICONS } = require(path.join(SRC_DIR, "lib", "icons.ts"));
const { BROWSER_SPECS, CATEGORY_LABELS } = require(path.join(SRC_DIR, "lib", "types.ts"));

function toPascalCase(kebab) {
  return kebab
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join("");
}

function isCommandDefinition(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    typeof value.id === "string" &&
    value.id.startsWith("textPowerTools.") &&
    typeof value.kind === "string"
  );
}

function collectRegistryExports() {
  const map = new Map();
  const files = fs
    .readdirSync(REGISTRY_DIR)
    .filter((f) => f.endsWith(".ts"))
    .sort();

  for (const file of files) {
    const baseName = file.slice(0, -3);
    const mod = require(path.join(REGISTRY_DIR, file));
    for (const [exportName, value] of Object.entries(mod)) {
      if (isCommandDefinition(value) && !map.has(value.id)) {
        map.set(value.id, { registryBaseName: baseName, exportName });
      }
    }
  }
  return map;
}

function buildInlineArguments(def) {
  const forceOptional = def.customView === "optionList" || def.customView === "textSlots";
  const params = (def.parameters ?? []).filter((p) => p.inline !== false).slice(0, 3);
  return params.map((p) => {
    const required = forceOptional ? false : Boolean(p.required || p.requireInlineSelection);
    if (p.type === "select") {
      return {
        name: p.name,
        type: "dropdown",
        placeholder: p.placeholder?.trim() || p.label,
        required,
        data: (p.options ?? []).map((opt) => ({
          title: opt.title,
          value: opt.value,
        })),
      };
    }
    return {
      name: p.name,
      type: "text",
      placeholder: p.placeholder?.trim() || p.defaultValue?.trim() || p.label,
      required,
    };
  });
}

function renderIndexWrapper() {
  return `import { LaunchProps } from "@raycast/api";
import { CommandBrowser } from "./components/CommandBrowser";

interface IndexLaunchContext {
  initialInput?: string;
}

export default function Command(props: LaunchProps<{ launchContext?: IndexLaunchContext }>) {
  return <CommandBrowser initialInput={props.launchContext?.initialInput} />;
}
`;
}

function renderBrowserWrapper(browserName, categories) {
  if (browserName === "text-slots") {
    return `import { TextSlotsView } from "./components/TextSlotsView";

export default function Command() {
  return <TextSlotsView />;
}
`;
  }
  const cats = categories.map((c) => JSON.stringify(c)).join(", ");
  return `import { CommandBrowser } from "./components/CommandBrowser";

export default function Command() {
  return <CommandBrowser categories={[${cats}]} />;
}
`;
}

function renderNoViewWrapper(registryBaseName, exportName) {
  return `import { runNoViewCommand } from "./components/executor";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default async function Command() {
  await runNoViewCommand(${exportName});
}
`;
}

function renderConvertCaseWrapper(registryBaseName, exportName) {
  return `import { ConvertCaseView } from "./components/ConvertCaseView";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default function Command() {
  return <ConvertCaseView command={${exportName}} />;
}
`;
}

function renderRegexTesterWrapper(registryBaseName, exportName) {
  return `import { RegexTesterView } from "./components/RegexTesterView";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default function Command() {
  return <RegexTesterView command={${exportName}} />;
}
`;
}

function renderTextSlotsDirectWrapper(registryBaseName, exportName, cliName, hasInlineArgs) {
  if (!hasInlineArgs) {
    return `import { TextSlotsDirectCommand } from "./components/TextSlotsView";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default function Command() {
  return <TextSlotsDirectCommand command={${exportName}} />;
}
`;
  }
  const typeName = toPascalCase(cliName);
  return `import { LaunchProps } from "@raycast/api";
import { TextSlotsDirectCommand } from "./components/TextSlotsView";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default function Command(props: LaunchProps<{ arguments: Arguments.${typeName} }>) {
  return <TextSlotsDirectCommand command={${exportName}} inlineArguments={props.arguments} />;
}
`;
}

function renderViewWrapper(registryBaseName, exportName, cliName, hasInlineArgs) {
  if (!hasInlineArgs) {
    return `import { DirectCommand } from "./components/DirectCommand";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default function Command() {
  return <DirectCommand command={${exportName}} />;
}
`;
  }
  const typeName = toPascalCase(cliName);
  return `import { LaunchProps } from "@raycast/api";
import { DirectCommand } from "./components/DirectCommand";
import { ${exportName} } from "./lib/registry/${registryBaseName}";

export default function Command(props: LaunchProps<{ arguments: Arguments.${typeName} }>) {
  return <DirectCommand command={${exportName}} inlineArguments={props.arguments} />;
}
`;
}

function assertIconPairExists(relIcon, context) {
  const lightPath = path.join(ASSETS_DIR, relIcon);
  if (!fs.existsSync(lightPath)) {
    throw new Error(`Missing icon asset for ${context}: assets/${relIcon}`);
  }
  const darkRelIcon = relIcon.replace(/\.png$/, "@dark.png");
  const darkPath = path.join(ASSETS_DIR, darkRelIcon);
  if (!fs.existsSync(darkPath)) {
    throw new Error(`Missing dark icon asset for ${context}: assets/${darkRelIcon}`);
  }
}

function main() {
  const exportMap = collectRegistryExports();
  const seenCliNames = new Set();
  const keepRootFiles = new Set(["index.tsx", "pipelines.tsx"]);
  const manifestCommands = [];

  manifestCommands.push({
    name: "index",
    title: "Text Power Tools",
    subtitle: `All ${ALL_COMMANDS.length} Commands`,
    description: `Browse, search, preview, chain, and run all ${ALL_COMMANDS.length} text manipulation commands on selected text or clipboard.`,
    mode: "view",
  });

  const pipelinesIcon = "icons/pipelines.png";
  assertIconPairExists(pipelinesIcon, "pipelines");
  manifestCommands.push({
    name: "pipelines",
    title: "Pipelines & Chains",
    subtitle: "Text Power Tools",
    description: "Build, save, preview, and run multi-step text transformation pipelines.",
    mode: "view",
    icon: pipelinesIcon,
  });

  const indexPath = path.join(SRC_DIR, "index.tsx");
  if (!fs.existsSync(indexPath)) {
    fs.writeFileSync(indexPath, renderIndexWrapper(), "utf8");
  }

  for (const browser of BROWSER_SPECS) {
    assertIconPairExists(browser.icon, `browser ${browser.name}`);
    manifestCommands.push({
      name: browser.name,
      title: browser.title,
      subtitle: browser.subtitle,
      description: browser.description,
      mode: "view",
      icon: browser.icon,
    });
    const fileName = `${browser.name}.tsx`;
    keepRootFiles.add(fileName);
    fs.writeFileSync(path.join(SRC_DIR, fileName), renderBrowserWrapper(browser.name, browser.categories), "utf8");
  }

  for (const def of ALL_COMMANDS) {
    const exportInfo = exportMap.get(def.id);
    if (!exportInfo) {
      throw new Error(`Command ${def.id} has no direct named export in src/lib/registry/*.ts`);
    }

    if (typeof def.cliName !== "string" || !def.cliName.startsWith("cmd-")) {
      throw new Error(`Command ${def.id} is missing a valid cliName starting with "cmd-" (got: ${String(def.cliName)})`);
    }
    if (seenCliNames.has(def.cliName)) {
      throw new Error(`Duplicate cliName "${def.cliName}" on command ${def.id}`);
    }
    seenCliNames.add(def.cliName);

    const icon = COMMAND_ICONS[def.id];
    if (!icon || typeof icon !== "string") {
      throw new Error(`Command ${def.id} is missing an entry in COMMAND_ICONS`);
    }
    assertIconPairExists(icon, def.id);

    const params = def.parameters ?? [];
    const isNoView = params.length === 0 && !def.customView;
    const inlineArgs = isNoView ? [] : buildInlineArguments(def);
    const entry = {
      name: def.cliName,
      title: def.title,
      subtitle: CATEGORY_LABELS[def.category],
      description: `${def.title} (${def.id})`,
      mode: isNoView ? "no-view" : "view",
      icon,
    };

    if (!isNoView && inlineArgs.length > 0) {
      entry.arguments = inlineArgs;
    }

    if (Array.isArray(def.keywords) && def.keywords.length > 0) {
      if (def.keywords.length > 12) {
        throw new Error(`Command ${def.id} has ${def.keywords.length} keywords (Raycast schema max is 12)`);
      }
      entry.keywords = def.keywords;
    }

    manifestCommands.push(entry);

    const fileName = `${def.cliName}.tsx`;
    keepRootFiles.add(fileName);
    const content = isNoView
      ? renderNoViewWrapper(exportInfo.registryBaseName, exportInfo.exportName)
      : def.customView === "convertCase"
        ? renderConvertCaseWrapper(exportInfo.registryBaseName, exportInfo.exportName)
        : def.customView === "regexTester"
          ? renderRegexTesterWrapper(exportInfo.registryBaseName, exportInfo.exportName)
          : def.customView === "textSlots"
            ? renderTextSlotsDirectWrapper(
                exportInfo.registryBaseName,
                exportInfo.exportName,
                def.cliName,
                inlineArgs.length > 0,
              )
            : renderViewWrapper(exportInfo.registryBaseName, exportInfo.exportName, def.cliName, inlineArgs.length > 0);
    fs.writeFileSync(path.join(SRC_DIR, fileName), content, "utf8");
  }

  // Delete stale root-level .tsx files in src/ not present in the manifest
  const rootEntries = fs.readdirSync(SRC_DIR, { withFileTypes: true });
  const removed = [];
  for (const dirent of rootEntries) {
    if (dirent.isFile() && dirent.name.endsWith(".tsx") && !keepRootFiles.has(dirent.name)) {
      fs.unlinkSync(path.join(SRC_DIR, dirent.name));
      removed.push(dirent.name);
    }
  }

  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf8"));
  pkg.commands = manifestCommands;
  fs.writeFileSync(PACKAGE_JSON_PATH, `${JSON.stringify(pkg, null, 2)}\n`, "utf8");

  console.log(
    `Synced ${ALL_COMMANDS.length} flat commands + ${BROWSER_SPECS.length} browsers + index (${manifestCommands.length} total). Removed ${removed.length} stale files.`,
  );
  if (removed.length > 0) {
    console.log(`Removed: ${removed.join(", ")}`);
  }
}

main();
