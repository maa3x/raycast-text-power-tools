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
});
