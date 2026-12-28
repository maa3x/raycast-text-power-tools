const { describe, it, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Module = require("node:module");

const calls = [];
const data = new Map();
let historyEnabled = true;

const PopToRootType = {
  Default: "default",
  Immediate: "immediate",
  Suspended: "suspended",
};

const raycastApiStub = {
  PopToRootType,
  Toast: { Style: { Success: "success", Failure: "failure" } },
  Clipboard: {
    async paste(text) {
      calls.push({ fn: "Clipboard.paste", args: [text] });
    },
    async copy(text) {
      calls.push({ fn: "Clipboard.copy", args: [text] });
    },
    async readText() {
      return "";
    },
  },
  async getSelectedText() {
    return "";
  },
  async showHUD(title, options) {
    calls.push({ fn: "showHUD", args: [title, options] });
  },
  async showToast(options) {
    calls.push({ fn: "showToast", args: [options] });
  },
  LocalStorage: {
    async getItem(key) {
      return data.get(key);
    },
    async setItem(key, value) {
      data.set(key, value);
    },
    async removeItem(key) {
      data.delete(key);
    },
  },
  getPreferenceValues() {
    return { recordOutputHistory: historyEnabled };
  },
};

const raycastUtilsStub = {
  async showFailureToast(err, opts) {
    calls.push({ fn: "showFailureToast", args: [err, opts] });
  },
};

const originalLoad = Module._load;
Module._load = function patchedLoad(request, parent, isMain) {
  if (request === "@raycast/api") {
    return raycastApiStub;
  }
  if (request === "@raycast/utils") {
    return raycastUtilsStub;
  }
  return originalLoad.call(this, request, parent, isMain);
};

const executorPath = require.resolve("../src/components/executor.ts");
const settingsPath = require.resolve("../src/components/settings.ts");
const storagePath = require.resolve("../src/components/storage.ts");

const executor = require(executorPath);

after(() => {
  Module._load = originalLoad;
  delete require.cache[executorPath];
  delete require.cache[settingsPath];
  delete require.cache[storagePath];
});

beforeEach(() => {
  calls.length = 0;
  data.clear();
  historyEnabled = true;
});

const dummyCommand = {
  id: "textPowerTools.dummy",
  title: "Dummy Command",
  category: "Format",
  kind: "transform",
  execute: () => ({ output: "ABC" }),
};

const expectedHudOptions = {
  clearRootSearch: true,
  popToRootType: PopToRootType.Immediate,
};

describe("executor delivery HUD", () => {
  it("showDeliveryHUD calls showHUD with clearRootSearch and PopToRootType.Immediate", async () => {
    assert.equal(typeof executor.showDeliveryHUD, "function");
    await executor.showDeliveryHUD("Done");
    assert.deepEqual(calls, [{ fn: "showHUD", args: ["Done", expectedHudOptions] }]);
  });

  it("deliverResult paste calls Clipboard.paste before immediate pop-to-root showHUD", async () => {
    await executor.deliverResult(dummyCommand, { output: "ABC" }, "paste", { useHUD: true });
    assert.deepEqual(calls, [
      { fn: "Clipboard.paste", args: ["ABC"] },
      { fn: "showHUD", args: ["Pasted: Dummy Command", expectedHudOptions] },
    ]);
  });

  it("deliverResult paste with clipboardText restores clipboard before immediate pop-to-root showHUD", async () => {
    await executor.deliverResult(dummyCommand, { output: "ABC", clipboardText: "CUT" }, "paste", { useHUD: true });
    assert.deepEqual(calls, [
      { fn: "Clipboard.paste", args: ["ABC"] },
      { fn: "Clipboard.copy", args: ["CUT"] },
      { fn: "showHUD", args: ["Pasted: Dummy Command", expectedHudOptions] },
    ]);
  });

  it("deliverResult copy and copyOnly call Clipboard.copy before immediate pop-to-root showHUD", async () => {
    await executor.deliverResult(dummyCommand, { output: "ABC" }, "copy", { useHUD: true });
    assert.deepEqual(calls, [
      { fn: "Clipboard.copy", args: ["ABC"] },
      { fn: "showHUD", args: ["Copied: Dummy Command", expectedHudOptions] },
    ]);

    calls.length = 0;
    await executor.deliverResult(dummyCommand, { output: "ABC", clipboardText: "ONLY", copyOnly: true }, "paste", {
      useHUD: true,
    });
    assert.deepEqual(calls, [
      { fn: "Clipboard.copy", args: ["ONLY"] },
      { fn: "showHUD", args: ["Copied: Dummy Command", expectedHudOptions] },
    ]);
  });

  it("deliverResult sideEffectOnly respects useHUD flag", async () => {
    await executor.deliverResult(dummyCommand, { output: "", sideEffectOnly: true, message: "Saved" }, "paste", {
      useHUD: true,
    });
    assert.deepEqual(calls, [{ fn: "showHUD", args: ["Saved", expectedHudOptions] }]);

    calls.length = 0;
    await executor.deliverResult(dummyCommand, { output: "", sideEffectOnly: true, message: "Saved" }, "paste", {
      useHUD: false,
    });
    assert.deepEqual(calls, [
      {
        fn: "showToast",
        args: [{ style: "success", title: "Dummy Command", message: "Saved" }],
      },
    ]);
  });

  it("prevents components other than executor.ts from calling raw showHUD(", () => {
    const componentsDir = path.join(__dirname, "..", "src", "components");
    const files = fs.readdirSync(componentsDir).filter((name) => /\.(ts|tsx)$/.test(name) && name !== "executor.ts");
    const offenders = [];

    for (const file of files) {
      const content = fs.readFileSync(path.join(componentsDir, file), "utf8");
      if (/\bshowHUD\s*\(/.test(content)) {
        offenders.push(file);
      }
    }

    assert.deepEqual(offenders, [], `Raw showHUD() calls found in: ${offenders.join(", ")}`);
  });
});

describe("output history and private operations", () => {
  const storage = require(storagePath);
  const history = () => storage.getOutputHistory();
  const run = (options = {}) => executor.executeCommandDefinition(dummyCommand, {}, "abc", "", options);

  it("only commits after the destination accepted the actual text", async (t) => {
    const res = await run();
    assert.deepEqual(await history(), []);
    const stub = t.mock.method(raycastApiStub.Clipboard, "copy", async () => {
      throw Error("cancel");
    });
    await assert.rejects(executor.deliverResult(dummyCommand, res, "copy"), /cancel/);
    assert.deepEqual(await history(), []);
    stub.mock.restore();
    await executor.deliverResult(dummyCommand, { ...res, copyOnly: true, clipboardText: "actual" }, "paste");
    assert.deepEqual(
      (await history()).map((x) => [x.input, x.output]),
      [["abc", "actual"]],
    );
  });

  it("never pastes twice when cut clipboard restoration fails", async (t) => {
    t.mock.method(raycastApiStub.Clipboard, "copy", async () => {
      throw Error("unavailable");
    });
    await executor.deliverResult(dummyCommand, { ...(await run()), clipboardText: "cut" }, "paste");
    assert.equal(calls.filter((c) => c.fn === "Clipboard.paste").length, 1);
    assert.deepEqual(
      (await history()).map((x) => x.output),
      ["ABC"],
    );
  });

  it("keeps all sensitive manual and saved chain positions private", async () => {
    for (const id of ["textPowerTools.jwt", "textPowerTools.redactObfuscate", "textPowerTools.generateRandomString"]) {
      assert.deepEqual(await storage.togglePrivateId(id), []);
      for (const index of [0, 1, 2]) {
        const stepIds = ["a", "b", "c"];
        stepIds[index] = id;
        await executor.deliverResult(
          dummyCommand,
          await run({ chainSteps: stepIds.map((commandId) => ({ commandId })) }),
          "copy",
        );
        await executor.deliverResult(
          dummyCommand,
          { output: "protected", history: { isPipeline: true, stepIds, input: "private" } },
          "paste",
        );
      }
    }
    assert.deepEqual(await history(), []);
  });

  it("reads custom exclusions again at delivery and respects disabled history", async () => {
    const result = await run();
    await storage.togglePrivateId(dummyCommand.id);
    await executor.deliverResult(dummyCommand, result, "copy");
    await executor.deliverResult(
      dummyCommand,
      { output: "hidden", history: { isPipeline: true, stepIds: [dummyCommand.id] } },
      "copy",
    );
    assert.deepEqual(await history(), []);
    await storage.togglePrivateId(dummyCommand.id);
    historyEnabled = false;
    await executor.deliverResult(dummyCommand, await run(), "copy");
    assert.deepEqual(await history(), []);
    historyEnabled = true;
    await executor.deliverResult(dummyCommand, await run(), "paste");
    assert.equal((await history()).length, 1);
  });

  it("filters old secrets on read and strips them on save without mutating runtime values", async () => {
    const pipeline = {
      id: "old",
      name: "Signing",
      steps: [{ commandId: "textPowerTools.jwt", params: { direction: "encodeHS256", secret: "temporary" } }],
    };
    data.set("pipelines.v1", JSON.stringify([pipeline]));
    assert.deepEqual((await storage.getSavedPipelines())[0].steps[0].params, { direction: "encodeHS256" });
    await storage.savePipeline(pipeline);
    assert.equal(pipeline.steps[0].params.secret, "temporary");
    assert.ok(!data.get("pipelines.v1").includes("temporary"));
  });

  it("uses the displayed result without regenerating or copying a sample", async () => {
    const { buildCommandPreview } = require("../src/lib/preview.ts");
    const { DEFAULT_SETTINGS } = require("../src/lib/types.ts");
    let i = 0;
    const command = { ...dummyCommand, kind: "generate", execute: () => ({ output: String(++i) }) };
    const args = { command, input: "", clipboard: "", inputSourceLabel: "Test", settings: DEFAULT_SETTINGS };
    const preview = buildCommandPreview(args);
    const res = await executor.executeCommandDefinition(command, {}, "", "", { preview: preview.result });
    await executor.deliverResult(command, res, "copy");
    assert.equal(i, 1);
    assert.equal(calls[0].args[0], "1");
    assert.equal(buildCommandPreview({ ...args, command: dummyCommand }).result, undefined);
    assert.equal(buildCommandPreview({ ...args, command: dummyCommand, input: "x".repeat(2001) }).result, undefined);
  });

  it("supports setTextSlot append mode with custom and default separators without affecting other slots", async () => {
    const { setTextSlotCommand } = require("../src/lib/registry/slots/setTextSlot.ts");
    await storage.setTextSlot(2, "keep-me");
    await executor.executeCommandDefinition(setTextSlotCommand, { slot: "1", mode: "replace" }, "a", "");
    await executor.executeCommandDefinition(
      setTextSlotCommand,
      { slot: "1", mode: "append", separator: "-" },
      "b",
      "",
    );
    assert.equal(await storage.getTextSlot(1), "a-b");
    await executor.executeCommandDefinition(setTextSlotCommand, { slot: "1", mode: "append" }, "c", "");
    assert.equal(await storage.getTextSlot(1), "a-b\nc");
    assert.equal(await storage.getTextSlot(2), "keep-me");

    // Empty slot append avoids leading separator
    await executor.executeCommandDefinition(
      setTextSlotCommand,
      { slot: "3", mode: "append", separator: "-" },
      "first",
      "",
    );
    assert.equal(await storage.getTextSlot(3), "first");

    // Slot metadata updatedAt persisted alongside textSlot.N without altering slot string format
    const meta = await storage.getSlotMetadataMap();
    assert.equal(typeof meta["1"].updatedAt, "number");
    assert.equal(data.get("textSlot.1"), "a-b\nc");
  });

  it("supports scoped and age-based clearFilterHistory while preserving unrelated keys", async () => {
    const { clearFilterHistoryCommand } = require("../src/lib/registry/filter/clearFilterHistory.ts");
    const nowMs = Date.now();
    const oldMs = nowMs - 10 * 86_400_000;
    const recentMs = nowMs - 1 * 86_400_000;

    data.set(
      "history.filterText-string",
      JSON.stringify(["legacy-plain", { value: "old-filter", createdAt: oldMs }, { value: "new-filter", createdAt: recentMs }]),
    );
    data.set("history.extractInfo-filter", JSON.stringify([{ value: "old-ext", createdAt: oldMs }]));
    data.set("history.extractInfo-replacement", JSON.stringify([{ value: "new-rep", createdAt: recentMs }]));
    await storage.recordOutputHistoryEntry({
      id: "keep-out",
      commandId: "textPowerTools.dummy",
      commandTitle: "Dummy",
      timestamp: nowMs,
      output: "safe-output",
    });

    // Clearing extract history leaves filter history and recent outputs untouched
    await executor.executeCommandDefinition(
      clearFilterHistoryCommand,
      { scope: "extract", olderThanDays: "0" },
      "",
      "",
    );
    assert.deepEqual(await storage.getHistory("history.extractInfo-filter"), []);
    assert.deepEqual(await storage.getHistory("history.extractInfo-replacement"), []);
    assert.deepEqual(await storage.getHistory("history.filterText-string"), [
      "legacy-plain",
      "old-filter",
      "new-filter",
    ]);
    assert.equal((await storage.getOutputHistory()).length, 1);

    // Age-based clearing removes only old entries and preserves recent & legacy unknown-age plain strings
    await executor.executeCommandDefinition(
      clearFilterHistoryCommand,
      { scope: "filter", olderThanDays: "5" },
      "",
      "",
    );
    assert.deepEqual(await storage.getHistory("history.filterText-string"), ["legacy-plain", "new-filter"]);
    assert.equal((await storage.getOutputHistory()).length, 1);
  });

  it("records lastOperation without input text or persist:false secrets", async () => {
    const { jwtCommand } = require("../src/lib/registry/encode/jwt.ts");
    await executor.executeCommandDefinition(
      jwtCommand,
      { direction: "encodeHS256", secret: "super-secret-key" },
      '{"sub":"alice"}',
      "",
    );
    const lastOp = await storage.getLastOperation();
    assert.ok(lastOp);
    assert.equal(lastOp.commandId, "textPowerTools.jwt");
    assert.equal(lastOp.params.direction, "encodeHS256");
    assert.equal(lastOp.params.secret, undefined);
    const raw = data.get("lastOperation.v1");
    assert.ok(!raw.includes("super-secret-key"));
    assert.ok(!raw.includes("alice"));
  });

  it("refuses to overwrite corrupt JSON storage values with empty defaults", async () => {
    const { sortLinesCommand } = require("../src/lib/registry/sort/sortLines.ts");
    const cases = [
      [
        "outputHistory.v1",
        () =>
          storage.recordOutputHistoryEntry({
            id: "new",
            commandId: dummyCommand.id,
            commandTitle: dummyCommand.title,
            timestamp: 1,
            output: "x",
          }),
      ],
      [
        "outputHistory.v1",
        () => storage.deleteOutputHistoryEntry("gone"),
      ],
      [
        "lastParams.v1",
        () => storage.saveCommandParams(sortLinesCommand, { method: "natural" }),
      ],
      ["lastParams.v1", () => storage.resetCommandParams("textPowerTools.sortLines")],
      [
        "pipelines.v1",
        () => storage.savePipeline({ id: "p", name: "P", steps: [{ commandId: dummyCommand.id, params: {} }] }),
      ],
      ["pipelines.v1", () => storage.deletePipeline("p")],
      [
        "toolPresets.v1",
        () => storage.saveToolPreset(sortLinesCommand, "Preset", { method: "natural" }),
      ],
      ["slotMeta.v1", () => storage.setTextSlot(1, "new content")],
      ["slotMeta.v1", () => storage.renameTextSlot(1, "Name")],
      ["commandUsage.v1", () => storage.recordCommandUsage(dummyCommand.id)],
      ["commandFavorites.v1", () => storage.toggleFavoriteCommand(dummyCommand.id)],
      ["history.filterText-string", () => storage.pushHistory("history.filterText-string", "query")],
      [
        "history.filterText-string",
        () => storage.clearHistory(["history.filterText-string"], { olderThanDays: 1 }),
      ],
      ["lastOperation.v1", () => storage.saveLastOperation(dummyCommand, {})],
    ];

    for (const [key, write] of cases) {
      data.clear();
      const corrupt = "{definitely not valid json";
      data.set(key, corrupt);
      await assert.rejects(write(), `expected ${key} write to reject on corrupt data`);
      assert.equal(data.get(key), corrupt, `corrupt value for ${key} must be preserved`);
    }

    for (const key of ["outputHistory.v1", "pipelines.v1", "toolPresets.v1", "commandUsage.v1"]) {
      data.clear();
      const wrongShape = key === "commandUsage.v1" ? "[]" : "{}";
      data.set(key, wrongShape);
      const writer =
        key === "outputHistory.v1"
          ? () =>
              storage.recordOutputHistoryEntry({
                id: "new",
                commandId: dummyCommand.id,
                commandTitle: dummyCommand.title,
                timestamp: 1,
                output: "x",
              })
          : key === "pipelines.v1"
            ? () => storage.savePipeline({ id: "p", name: "P", steps: [] })
            : key === "toolPresets.v1"
              ? () => storage.saveToolPreset(sortLinesCommand, "Preset", { method: "natural" })
              : () => storage.recordCommandUsage(dummyCommand.id);
      await assert.rejects(writer(), `expected ${key} write to reject wrong top-level shape`);
      assert.equal(data.get(key), wrongShape, `wrong-shaped value for ${key} must be preserved`);
    }

    data.clear();
    data.set("slotMeta.v1", "{bad");
    await assert.rejects(storage.setTextSlot(1, "new content"));
    assert.equal(data.get("textSlot.1"), undefined, "slot text must not be partially written when metadata is corrupt");
  });

  it("runNoViewCommand keeps instant defaults without leaking or overwriting saved browser params", async () => {
    const { reverseLinesCommand } = require("../src/lib/registry/sort/reverseLines.ts");
    const { shuffleLinesCommand } = require("../src/lib/registry/sort/shuffleLines.ts");
    const { slugifyCommand } = require("../src/lib/registry/case/slugify.ts");
    const { reverseTextCommand } = require("../src/lib/registry/case/reverseText.ts");
    const originalRead = raycastApiStub.Clipboard.readText;
    const originalSelected = raycastApiStub.getSelectedText;
    try {
      const cases = [
        {
          command: reverseLinesCommand,
          saved: { scope: "paragraphs" },
          input: "a\nb\n\nc\nd",
          expected: "d\nc\n\nb\na",
        },
        {
          command: reverseTextCommand,
          saved: { unit: "words" },
          input: "ab cd",
          expected: "dc ba",
        },
        {
          command: slugifyCommand,
          saved: { alphabet: "unicode", separator: "_" },
          input: "Café Déjà",
          expected: "cafe-deja",
          browserExpected: "café_déjà",
        },
        {
          command: shuffleLinesCommand,
          saved: { fixedStart: "99" },
          input: "a\nb\nc",
          expected: null,
        },
      ];

      for (const testCase of cases) {
        data.clear();
        calls.length = 0;
        await storage.saveCommandParams(testCase.command, testCase.saved);
        raycastApiStub.Clipboard.readText = async () => testCase.input;
        raycastApiStub.getSelectedText = async () => "";
        await executor.runNoViewCommand(testCase.command);
        const pasteCalls = calls.filter((c) => c.fn === "Clipboard.paste");
        assert.equal(pasteCalls.length, 1, `${testCase.command.id} should paste once`);
        assert.equal(
          calls.filter((c) => c.fn === "showFailureToast").length,
          0,
          `${testCase.command.id} should not fail in direct mode`,
        );
        if (testCase.expected === null) {
          assert.deepEqual(pasteCalls[0].args[0].split("\n").sort(), ["a", "b", "c"]);
        } else {
          assert.equal(pasteCalls[0].args[0], testCase.expected);
        }
        assert.deepEqual(await storage.getSavedCommandParams(testCase.command.id), testCase.saved);
        if (testCase.browserExpected) {
          const saved = (await storage.getSavedCommandParams(testCase.command.id)) ?? {};
          const res = await executor.executeCommandDefinition(
            testCase.command,
            saved,
            testCase.input,
            "",
            { saveStickyParams: false },
          );
          assert.equal(res.output, testCase.browserExpected);
        }
      }
    } finally {
      raycastApiStub.Clipboard.readText = originalRead;
      raycastApiStub.getSelectedText = originalSelected;
    }
  });

  it("repeats the last operation on fresh input without inheriting a chain or old input", async () => {
    const { sortLinesCommand } = require("../src/lib/registry/sort/sortLines.ts");
    await executor.executeCommandDefinition(
      sortLinesCommand,
      { method: "natural", direction: "descending" },
      "b\na\nc",
      "",
      { chainSteps: [{ commandId: "textPowerTools.inspectText" }] },
    );
    const lastOp = await storage.getLastOperation();
    assert.ok(lastOp);
    assert.equal(lastOp.commandId, sortLinesCommand.id);
    assert.deepEqual(lastOp.params, { method: "natural", direction: "descending" });

    const repeated = await executor.executeCommandDefinition(sortLinesCommand, lastOp.params, "a\nc\nb", "");
    assert.equal(repeated.output, "c\nb\na");
    assert.equal(repeated.history?.stepIds, undefined);
    assert.equal(repeated.history?.input, "a\nc\nb");
  });

  it("treats disabled sensitive pipeline steps as private while skipping their signing key prompt", async () => {
    const { pipelineHasSensitiveStep, pipelineNeedsSigningKey } = require("../src/lib/pipelines.ts");
    const steps = [
      { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
      { commandId: "textPowerTools.jwt", params: { direction: "encodeHS256" }, enabled: false },
    ];
    assert.equal(pipelineHasSensitiveStep(steps, []), true);
    assert.equal(pipelineNeedsSigningKey(steps), false);

    // Storage accepts boolean enabled and rejects invalid non-boolean enabled
    await storage.savePipeline({ id: "p-enabled", name: "With Disabled Step", steps });
    const loaded = await storage.getSavedPipelines();
    assert.equal(loaded[0].steps[1].enabled, false);

    data.set(
      "pipelines.v1",
      JSON.stringify([
        {
          id: "bad-enabled",
          name: "Bad",
          steps: [{ commandId: "textPowerTools.trimLines", params: {}, enabled: "no" }],
        },
      ]),
    );
    assert.deepEqual(await storage.getSavedPipelines(), []);
  });
});
