const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { ALL_COMMANDS } = require("../src/lib/commands.ts");
const { formatUnifiedDiff } = require("../src/lib/diff.ts");
const {
  STARTER_PIPELINES,
  getActivePipelineSteps,
  pipelineHasSensitiveStep,
  pipelineNeedsSigningKey,
  runPipeline,
  savedStep,
} = require("../src/lib/pipelines.ts");
const { DEFAULT_SETTINGS } = require("../src/lib/types.ts");

function makeCommandsById() {
  return new Map(ALL_COMMANDS.map((cmd) => [cmd.id, cmd]));
}

describe("formatUnifiedDiff", () => {
  it("reports no changes for identical inputs", () => {
    const res = formatUnifiedDiff("hello\nworld", "hello\nworld");
    assert.deepEqual(res, { diff: "", added: 0, removed: 0, changed: false });
    assert.deepEqual(formatUnifiedDiff("", ""), { diff: "", added: 0, removed: 0, changed: false });
  });

  it("handles insertions", () => {
    const res = formatUnifiedDiff("a\nc", "a\nb\nc");
    assert.equal(res.changed, true);
    assert.equal(res.added, 1);
    assert.equal(res.removed, 0);
    assert.match(res.diff, /^@@ -1,2 \+1,3 @@/m);
    assert.match(res.diff, /^\+b$/m);
    assert.match(res.diff, /^ a$/m);
    assert.match(res.diff, /^ c$/m);
  });

  it("handles deletions", () => {
    const res = formatUnifiedDiff("a\nb\nc", "a\nc");
    assert.equal(res.changed, true);
    assert.equal(res.added, 0);
    assert.equal(res.removed, 1);
    assert.match(res.diff, /^@@ -1,3 \+1,2 @@/m);
    assert.match(res.diff, /^-b$/m);
  });

  it("handles modifications with context lines", () => {
    const before = "l1\nl2\nl3\nl4\nold\nl6\nl7\nl8\nl9";
    const after = "l1\nl2\nl3\nl4\nnew\nl6\nl7\nl8\nl9";
    const res = formatUnifiedDiff(before, after, 2);
    assert.equal(res.changed, true);
    assert.equal(res.added, 1);
    assert.equal(res.removed, 1);
    assert.match(res.diff, /^@@ -3,5 \+3,5 @@/m);
    assert.match(res.diff, /^-old$/m);
    assert.match(res.diff, /^\+new$/m);
    assert.match(res.diff, /^ l3$/m);
    assert.match(res.diff, /^ l7$/m);
    assert.doesNotMatch(res.diff, /^ l1$/m);
    assert.doesNotMatch(res.diff, /^ l9$/m);
  });

  it("handles empty to non-empty and non-empty to empty", () => {
    const added = formatUnifiedDiff("", "first\nsecond");
    assert.equal(added.changed, true);
    assert.equal(added.added, 2);
    assert.equal(added.removed, 0);
    assert.match(added.diff, /^\+first$/m);
    assert.match(added.diff, /^\+second$/m);

    const removed = formatUnifiedDiff("first\nsecond", "");
    assert.equal(removed.changed, true);
    assert.equal(removed.added, 0);
    assert.equal(removed.removed, 2);
    assert.match(removed.diff, /^-first$/m);
    assert.match(removed.diff, /^-second$/m);
  });

  it("falls back cleanly for large inputs exceeding 2M LCS cells", () => {
    const linesA = Array.from({ length: 1500 }, (_, i) => `line-${i}`);
    const linesB = [...linesA];
    linesB[750] = "line-750-changed";
    linesB.splice(751, 0, "line-750-inserted");

    const res = formatUnifiedDiff(linesA.join("\n"), linesB.join("\n"));
    assert.equal(res.changed, true);
    assert.equal(res.removed, 1);
    assert.equal(res.added, 2);
    assert.match(res.diff, /^-line-750$/m);
    assert.match(res.diff, /^\+line-750-changed$/m);
    assert.match(res.diff, /^\+line-750-inserted$/m);
  });
});

describe("pipelines", () => {
  it("runs a multi-step chain and records accurate step traces", () => {
    const commandsById = makeCommandsById();
    const result = runPipeline(
      [
        { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
        { commandId: "textPowerTools.sortLines", params: { method: "natural", direction: "ascending" } },
        { commandId: "textPowerTools.deduplicateLines", params: { mode: "removeAll", sensitivity: "sensitive" } },
      ],
      commandsById,
      "  banana \n apple \n  banana\ncherry  ",
      "",
      DEFAULT_SETTINGS,
    );

    assert.equal(result.output, "apple\nbanana\ncherry");
    assert.equal(result.steps.length, 3);
    assert.equal(result.steps[0].stepIndex, 0);
    assert.equal(result.steps[0].commandId, "textPowerTools.trimLines");
    assert.equal(result.steps[0].lines, 4);
    assert.equal(result.steps[0].chars, result.steps[0].output.length);
    assert.equal(result.steps[1].output, "apple\nbanana\nbanana\ncherry");
    assert.equal(result.steps[2].lines, 3);
    assert.equal(result.steps[2].chars, "apple\nbanana\ncherry".length);
    assert.equal(result.warning, undefined);
  });

  it("collects warnings produced by pipeline steps", () => {
    const commandsById = new Map([
      [
        "test.warnStep",
        {
          id: "test.warnStep",
          title: "Warn Step",
          category: "Format",
          kind: "transform",
          execute: ({ input }) => ({ output: input.toUpperCase(), warning: "step warning" }),
        },
      ],
    ]);

    const res = runPipeline(
      [{ commandId: "test.warnStep", params: {} }],
      commandsById,
      "hello",
      "",
      DEFAULT_SETTINGS,
    );
    assert.equal(res.output, "HELLO");
    assert.equal(res.warning, "step warning");
  });

  it("throws clear errors for missing or non-pipelineable commands", () => {
    const commandsById = makeCommandsById();
    assert.throws(
      () => runPipeline([{ commandId: "textPowerTools.doesNotExist", params: {} }], commandsById, "hi", "", DEFAULT_SETTINGS),
      /Pipeline step 1: unknown command "textPowerTools\.doesNotExist"/,
    );

    const nonTransform = {
      id: "test.clearHistory",
      title: "Clear Filter History",
      category: "Filter",
      kind: "clearHistory",
      historyKeys: ["filter.query"],
    };
    const withNonTransform = new Map([[nonTransform.id, nonTransform]]);
    assert.throws(
      () => runPipeline([{ commandId: nonTransform.id, params: {} }], withNonTransform, "hi", "", DEFAULT_SETTINGS),
      /Pipeline step 1: "Clear Filter History" cannot run inside a pipeline/,
    );
  });

  it("defines 5 valid starter presets and runs presets 1–4 (and preset 5 when registered)", () => {
    const commandsById = makeCommandsById();
    assert.equal(STARTER_PIPELINES.length, 5);
    const ids = new Set();
    for (const preset of STARTER_PIPELINES) {
      assert.equal(preset.builtIn, true);
      assert.ok(preset.id && !ids.has(preset.id));
      ids.add(preset.id);
      assert.ok(preset.name.length > 0);
      assert.ok(preset.description && preset.description.length > 0);
      assert.ok(preset.steps.length >= 2);
    }

    const cleanRes = runPipeline(
      STARTER_PIPELINES[0].steps,
      commandsById,
      "  item2  \n\n item1 \nitem2\n",
      "",
      DEFAULT_SETTINGS,
    );
    assert.equal(cleanRes.output, "item1\nitem2\n");

    const emailRes = runPipeline(
      STARTER_PIPELINES[1].steps,
      commandsById,
      "Contact z@example.com, a@example.com, and z@example.com.",
      "",
      DEFAULT_SETTINGS,
    );
    assert.equal(emailRes.output, "a@example.com\nz@example.com");

    const slugRes = runPipeline(STARTER_PIPELINES[2].steps, commandsById, "Café Crème!", "", DEFAULT_SETTINGS);
    assert.equal(slugRes.output, "cafe-creme");

    const b64Res = runPipeline(STARTER_PIPELINES[3].steps, commandsById, '{\n  "a": 1,\n  "b": 2\n}', "", DEFAULT_SETTINGS);
    assert.equal(b64Res.output, Buffer.from('{"a":1,"b":2}', "utf8").toString("base64"));

    // Preset 5 depends on textPowerTools.jsonTransform (added by v21-json-markdown)
    if (commandsById.has("textPowerTools.jsonTransform")) {
      const jsonRes = runPipeline(
        STARTER_PIPELINES[4].steps,
        commandsById,
        '{"z":{"b":2,"a":1},"a":true}',
        "",
        DEFAULT_SETTINGS,
      );
      assert.deepEqual(JSON.parse(jsonRes.output), { a: true, "z.a": 1, "z.b": 2 });
    } else {
      assert.equal(STARTER_PIPELINES[4].steps[0].commandId, "textPowerTools.jsonTransform");
      assert.equal(STARTER_PIPELINES[4].steps[1].commandId, "textPowerTools.sortJsonKeys");
    }
  });

  it("skips disabled steps while preserving trace stepIndex and treating missing enabled as active", () => {
    const commandsById = makeCommandsById();
    const steps = [
      { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
      { commandId: "textPowerTools.doesNotExist", params: {}, enabled: false },
      { commandId: "textPowerTools.sortLines", params: { method: "natural", direction: "ascending" }, enabled: true },
      { commandId: "textPowerTools.deduplicateLines", params: { mode: "removeAll", sensitivity: "sensitive" }, enabled: false },
    ];

    const res = runPipeline(steps, commandsById, "  b \n a \n b  ", "", DEFAULT_SETTINGS);
    assert.equal(res.output, "a\nb\nb");
    assert.deepEqual(
      res.steps.map((s) => s.stepIndex),
      [0, 2],
    );
    assert.equal(getActivePipelineSteps(steps).length, 2);
  });

  it("supports partial execution with upToStepIndex", () => {
    const commandsById = makeCommandsById();
    const steps = [
      { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
      { commandId: "textPowerTools.sortLines", params: { method: "natural", direction: "ascending" }, enabled: false },
      { commandId: "textPowerTools.deduplicateLines", params: { mode: "removeAll", sensitivity: "sensitive" } },
    ];

    const neg = runPipeline(steps, commandsById, "  b \n a \n b  ", "", DEFAULT_SETTINGS, true, -1);
    assert.equal(neg.output, "  b \n a \n b  ");
    assert.deepEqual(neg.steps, []);

    const firstOnly = runPipeline(steps, commandsById, "  b \n a \n b  ", "", DEFAULT_SETTINGS, true, 0);
    assert.equal(firstOnly.output, "b\na\nb");
    assert.deepEqual(firstOnly.steps.map((s) => s.stepIndex), [0]);

    const throughDisabled = runPipeline(steps, commandsById, "  b \n a \n b  ", "", DEFAULT_SETTINGS, true, 1);
    assert.equal(throughDisabled.output, "b\na\nb");
    assert.deepEqual(throughDisabled.steps.map((s) => s.stepIndex), [0]);

    const all = runPipeline(steps, commandsById, "  b \n a \n b  ", "", DEFAULT_SETTINGS, false, 99);
    assert.equal(all.output, "b\na");
    assert.deepEqual(all.steps.map((s) => s.stepIndex), [0, 2]);
    assert.equal(all.steps[0].output, "");
  });

  it("checks sensitivity across all steps including disabled ones, and signing key only on active steps", () => {
    const steps = [
      { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
      { commandId: "textPowerTools.jwt", params: { direction: "encodeHS256", secret: "shh" }, enabled: false },
      { commandId: "textPowerTools.sortLines", params: { method: "natural", direction: "ascending" } },
    ];

    assert.equal(pipelineHasSensitiveStep(steps), true);
    assert.equal(pipelineNeedsSigningKey(steps), false);
    assert.equal(
      pipelineHasSensitiveStep([{ commandId: "textPowerTools.trimLines", params: {}, enabled: false }], [
        "textPowerTools.trimLines",
      ]),
      true,
    );

    const activeJwtSteps = [
      { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
      { commandId: "textPowerTools.jwt", params: { direction: "encodeHS256" }, enabled: true },
    ];
    assert.equal(pipelineNeedsSigningKey(activeJwtSteps, 0), false);
    assert.equal(pipelineNeedsSigningKey(activeJwtSteps, 1), true);
    assert.equal(pipelineNeedsSigningKey(activeJwtSteps), true);

    const saved = savedStep(steps[1]);
    assert.equal(saved.enabled, false);
    assert.deepEqual(saved.params, { direction: "encodeHS256" });
  });

  it("savedStep strips every persist:false parameter according to the registry", () => {
    const commandsById = makeCommandsById();
    for (const cmd of ALL_COMMANDS) {
      const secretParams = {};
      for (const p of cmd.parameters ?? []) {
        if (p.persist === false) secretParams[p.name] = "secret-value";
      }
      if (Object.keys(secretParams).length === 0) continue;
      const saved = savedStep({ commandId: cmd.id, params: { ...secretParams, keep: "yes" } });
      for (const name of Object.keys(secretParams)) {
        assert.equal(saved.params[name], undefined, `${cmd.id}.${name} should be stripped`);
      }
      assert.equal(saved.params.keep, "yes");
    }
    assert.ok(commandsById.has("textPowerTools.compareTextLists"));
    assert.deepEqual(
      savedStep({
        commandId: "textPowerTools.compareTextLists",
        params: { mode: "intersection", secondInput: "private second input" },
      }).params,
      { mode: "intersection" },
    );
    assert.deepEqual(
      savedStep({
        commandId: "textPowerTools.convertCaseToCase",
        params: { fromCase: "snakeCase", toCase: "camelCase", occurrences: "1,2" },
      }).params,
      { fromCase: "snakeCase", toCase: "camelCase" },
    );
  });
});
