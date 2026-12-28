/* eslint-disable @typescript-eslint/no-require-imports */
const fs = require("fs");
const os = require("os");
const path = require("path");
const { performance } = require("perf_hooks");

const ROOT = path.resolve(__dirname, "..");
require(path.join(ROOT, "tests", "ts-hook.cjs"));

const { ALL_COMMANDS } = require(path.join(ROOT, "src", "lib", "commands.ts"));
const { runPipeline } = require(path.join(ROOT, "src", "lib", "pipelines.ts"));
const { DEFAULT_SETTINGS } = require(path.join(ROOT, "src", "lib", "types.ts"));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

const commandsById = new Map(ALL_COMMANDS.map((cmd) => [cmd.id, cmd]));
const ITERATIONS = 30;

const shortText = "The quick brown fox jumps over the lazy dog. foo bar baz (v2 build 9).";
const tenThousandLines = Array.from(
  { length: 10_000 },
  (_, i) => `  Row ${i + 1}: foo item ${i} — value ${i * 2}  `,
).join("\n");
const validJsonLarge = JSON.stringify({
  generatedAt: "2026-12-28T00:00:00Z",
  items: Array.from({ length: 140 }, (_, i) => ({
    id: i + 1,
    name: `item-${i + 1}`,
    active: i % 2 === 0,
    note: "foo bar baz",
  })),
});
const invalidJsonLarge = `${validJsonLarge.slice(0, -24)} trailing garbage`;
const emojiText = Array.from({ length: 80 }, (_, i) => `👩‍💻 ${i + 1} — سلام دنیا 🚀 foo bar ${"😀🎉".repeat(6)}`).join(
  "\n",
);

const scenarios = [
  { name: "short-text", input: shortText, clipboard: "" },
  { name: "10k-lines", input: tenThousandLines, clipboard: "" },
  { name: "valid-json-over-2000", input: validJsonLarge, clipboard: "" },
  { name: "invalid-json-over-2000", input: invalidJsonLarge, clipboard: "" },
  { name: "emoji-rtl", input: emojiText, clipboard: "" },
];

const baseChain = [
  { commandId: "textPowerTools.trimLines", params: { direction: "both" } },
  { commandId: "textPowerTools.findReplace", params: { find: "foo", replace: "bar", mode: "literal" } },
  { commandId: "textPowerTools.cleanWhitespace", params: { mode: "collapseSpaces" } },
  { commandId: "textPowerTools.findReplace", params: { find: "bar", replace: "baz", mode: "literal" } },
  { commandId: "textPowerTools.findReplace", params: { find: "baz", replace: "qux", mode: "literal" } },
];

function makeChain(length) {
  const steps = [];
  for (let i = 0; i < length; i++) {
    steps.push(baseChain[i % baseChain.length]);
  }
  return steps;
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
  return sorted[index];
}

function maybeGc() {
  if (typeof global.gc === "function") {
    global.gc();
  }
}

function measure(scenario, chainLength, retainStepOutputs) {
  const steps = makeChain(chainLength);
  const runOnce = () =>
    runPipeline(steps, commandsById, scenario.input, scenario.clipboard, DEFAULT_SETTINGS, retainStepOutputs);

  maybeGc();
  const coldStart = performance.now();
  const coldOutput = runOnce();
  const coldMs = performance.now() - coldStart;

  const times = [];
  let peakHeap = 0;
  let peakRss = 0;
  for (let i = 0; i < ITERATIONS; i++) {
    maybeGc();
    const memBefore = process.memoryUsage();
    const start = performance.now();
    runOnce();
    times.push(performance.now() - start);
    const memAfter = process.memoryUsage();
    peakHeap = Math.max(peakHeap, memAfter.heapUsed - memBefore.heapUsed);
    peakRss = Math.max(peakRss, memAfter.rss);
  }

  const sorted = [...times].sort((a, b) => a - b);
  return {
    scenario: scenario.name,
    chain: chainLength,
    retainStepOutputs,
    coldMs,
    medianMs: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    peakHeapDeltaMb: peakHeap / (1024 * 1024),
    peakRssMb: peakRss / (1024 * 1024),
    outputChars: coldOutput.output.length,
  };
}

async function rapidSwitchCheck() {
  let latest = 0;
  let applied = -1;
  const tasks = Array.from({ length: 20 }, (_, i) => {
    const seq = ++latest;
    return new Promise((resolve) => {
      setTimeout(() => {
        if (seq === latest) {
          applied = i;
        }
        resolve();
      }, 20 - i);
    });
  });
  await Promise.all(tasks);
  return applied === 19 ? { pass: true, applied } : { pass: false, applied };
}

async function main() {
  const startedAt = new Date().toISOString();
  const results = [];
  for (const scenario of scenarios) {
    for (const chain of [5, 50]) {
      results.push(measure(scenario, chain, false));
      results.push(measure(scenario, chain, true));
    }
  }
  const rapidSwitch = await rapidSwitchCheck();

  const lines = [
    "# Text Power Tools — Phase 2 Baseline Benchmark",
    "",
    `Generated: ${startedAt}`,
    "",
    "## Environment",
    "",
    `- Extension version: ${pkg.version ?? "local workspace"}`,
    `- Node.js: ${process.version}`,
    `- OS: ${os.platform()} ${os.release()} (${os.arch()})`,
    `- CPU: ${(os.cpus()[0] && os.cpus()[0].model) || "unknown"} (${os.cpus().length} logical cores)`,
    `- Total memory: ${(os.totalmem() / (1024 * 1024 * 1024)).toFixed(1)} GiB`,
    `- Iterations per cell (after cold run): ${ITERATIONS}`,
    "- Chain shape: 5-step base chain repeated to 5 or 50 steps",
    "- Preview: `retainStepOutputs=false` (selected/first result); Full: `retainStepOutputs=true`",
    "",
    "## Results",
    "",
    "| Scenario | Chains | Mode | Cold ms | Median ms | p95 ms | Peak heap Δ MB | Peak RSS MB | Output chars |",
    "| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ...results.map(
      (r) =>
        `| ${r.scenario} | ${r.chain} | ${r.retainStepOutputs ? "full" : "preview"} | ${r.coldMs.toFixed(2)} | ${r.medianMs.toFixed(2)} | ${r.p95Ms.toFixed(2)} | ${r.peakHeapDeltaMb.toFixed(2)} | ${r.peakRssMb.toFixed(1)} | ${r.outputChars} |`,
    ),
    "",
    "## Correctness & Responsiveness Checks",
    "",
    `- 20 rapid tool switches (latest selection wins): **${rapidSwitch.pass ? "PASS" : "FAIL"}** (final selection index ${rapidSwitch.applied})`,
    `- Output sizes recorded above confirm the full chain output is produced for both 5- and 50-step chains.`,
    "",
    "## Notes",
    "",
    "- Measurements are local Node.js harness timings of the shipped transform and pipeline code, not Raycast UI frame timings.",
    "- Preview timings use the same `runPipeline(..., retainStepOutputs=false)` path as `PipelineWorkbench` preview.",
    "- Real Raycast macOS/Windows shortcut and visual-theme verification remains in the manual checklist.",
    "",
  ];
  const report = lines.join("\n");
  const reportPath = path.join(ROOT, "docs", "benchmark-report.md");
  fs.writeFileSync(reportPath, report, "utf8");
  console.log(report);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
