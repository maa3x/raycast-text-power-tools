const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { ALL_COMMANDS } = require("../src/lib/commands.ts");
const { COMMAND_ICONS } = require("../src/lib/icons.ts");

const ROOT = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT, "src");
const ASSETS_ICONS_DIR = path.join(ROOT, "assets", "icons");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

describe("manifest and registry parity", () => {
  it("matches package.json commands 1:1 with src/*.tsx files", () => {
    const pkgCmdNames = new Set(pkg.commands.map((c) => c.name));
    const srcCmdNames = new Set(
      fs
        .readdirSync(SRC_DIR)
        .filter((f) => f.endsWith(".tsx"))
        .map((f) => f.replace(/\.tsx$/, "")),
    );
    assert.deepEqual([...pkgCmdNames].sort(), [...srcCmdNames].sort());
  });

  it("matches every cmd-* entry in package.json with ALL_COMMANDS and COMMAND_ICONS", () => {
    const cmdById = new Map(ALL_COMMANDS.map((c) => [c.id, c]));
    const flatCommands = pkg.commands.filter((c) => c.name.startsWith("cmd-"));
    assert.equal(flatCommands.length, ALL_COMMANDS.length);

    for (const pc of flatCommands) {
      const idMatch = /\((textPowerTools\.[^)]+)\)/.exec(pc.description);
      assert.ok(idMatch, `Missing command id in description for ${pc.name}`);
      const id = idMatch[1];
      const def = cmdById.get(id);
      assert.ok(def, `Unknown command id ${id} in ${pc.name}`);

      assert.equal(pc.title, def.title, `Title mismatch for ${pc.name}`);
      assert.equal(pc.icon, COMMAND_ICONS[id], `Icon mismatch for ${pc.name}`);

      const src = fs.readFileSync(path.join(SRC_DIR, `${pc.name}.tsx`), "utf8");
      if (pc.mode === "no-view") {
        assert.ok(src.includes("runNoViewCommand"), `${pc.name} is no-view but does not use runNoViewCommand`);
        assert.equal((pc.arguments ?? []).length, 0, `${pc.name} is no-view but declares arguments`);
      } else {
        assert.ok(src.includes("DirectCommand"), `${pc.name} is view mode but does not use DirectCommand`);
      }

      const pkgArgs = pc.arguments ?? [];
      const defParams = def.parameters ?? [];
      assert.equal(pkgArgs.length, defParams.length, `Arg count mismatch for ${pc.name}`);

      for (let i = 0; i < pkgArgs.length; i++) {
        const a = pkgArgs[i];
        const p = defParams[i];
        assert.equal(a.name, p.name, `Arg name mismatch at index ${i} for ${pc.name}`);
        const expectedReq = Boolean(p.required || p.requireInlineSelection);
        assert.equal(Boolean(a.required), expectedReq, `Arg required mismatch for ${pc.name}.${a.name}`);
        if (a.type === "dropdown" && p.options) {
          assert.deepEqual(
            (a.data ?? []).map((x) => x.value),
            p.options.map((x) => x.value),
            `Arg options mismatch for ${pc.name}.${a.name}`,
          );
        }
      }
    }
  });

  it("has valid icon files for all commands and no unused assets/icons files", () => {
    const cmdIds = new Set(ALL_COMMANDS.map((c) => c.id));
    for (const id of cmdIds) {
      assert.ok(COMMAND_ICONS[id], `Missing icon in COMMAND_ICONS for ${id}`);
    }
    for (const id of Object.keys(COMMAND_ICONS)) {
      assert.ok(cmdIds.has(id), `Extra icon in COMMAND_ICONS for ${id}`);
    }

    const usedIcons = new Set();
    for (const c of pkg.commands) {
      if (c.icon) {
        usedIcons.add(c.icon);
        assert.ok(fs.existsSync(path.join(ROOT, "assets", c.icon)), `Missing icon file assets/${c.icon}`);
      }
    }
    for (const icon of Object.values(COMMAND_ICONS)) {
      usedIcons.add(icon);
      assert.ok(fs.existsSync(path.join(ROOT, "assets", icon)), `Missing icon file assets/${icon}`);
    }

    const assetIcons = fs.readdirSync(ASSETS_ICONS_DIR).map((f) => `icons/${f}`);
    const unusedIcons = assetIcons.filter((icon) => !usedIcons.has(icon));
    assert.deepEqual(unusedIcons, [], `Unused icon files: ${unusedIcons.join(", ")}`);
  });

  it("exposes every command category in at least one grouped browser", () => {
    const browsers = [
      "filter-lines",
      "change-case",
      "sort-lines",
      "encode-decode",
      "generate-fake-data",
      "insert-data",
      "remove-clean",
      "text-slots",
    ];
    const coveredCats = new Set();
    for (const browser of browsers) {
      const txt = fs.readFileSync(path.join(SRC_DIR, `${browser}.tsx`), "utf8");
      for (const m of txt.matchAll(/"([A-Za-z]+)"/g)) {
        coveredCats.add(m[1]);
      }
    }
    for (const cmd of ALL_COMMANDS) {
      assert.ok(coveredCats.has(cmd.category), `Category ${cmd.category} (${cmd.id}) not in any grouped browser`);
    }
  });
});
