const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { runDefinition } = require("../src/lib/execute.ts");
const {
  ADVANCED_COMMANDS,
  applyTemplateCommand,
  compareTextListsCommand,
  multiFindReplaceCommand,
} = require("../src/lib/registry/advanced.ts");
const { DEFAULT_SETTINGS } = require("../src/lib/types.ts");

function runCmd(cmd, input, params = {}, clipboard = "") {
  return runDefinition(cmd, { input, clipboard, params, settings: DEFAULT_SETTINGS });
}

describe("ADVANCED_COMMANDS registry", () => {
  it("exports compareTextListsCommand, multiFindReplaceCommand, and applyTemplateCommand", () => {
    assert.equal(ADVANCED_COMMANDS.length, 3);
    assert.deepEqual(
      ADVANCED_COMMANDS.map((c) => c.id),
      [
        "textPowerTools.compareTextLists",
        "textPowerTools.multiFindReplace",
        "textPowerTools.applyTemplate",
      ],
    );
  });
});

describe("compareTextListsCommand", () => {
  it("matches exact command metadata and parameter specs", () => {
    assert.equal(compareTextListsCommand.id, "textPowerTools.compareTextLists");
    assert.equal(compareTextListsCommand.cliName, "cmd-compare-text-lists");
    assert.equal(compareTextListsCommand.title, "Compare Texts & Lists");
    assert.equal(compareTextListsCommand.category, "Filter");
    assert.equal(compareTextListsCommand.customView, "optionList");
    assert.equal(compareTextListsCommand.lineBased, false);

    const byName = new Map(compareTextListsCommand.parameters.map((p) => [p.name, p]));
    assert.deepEqual(
      byName.get("mode").options.map((o) => o.value),
      ["unifiedDiff", "intersection", "diffFirstOnly", "diffSecondOnly", "symmetricDiff", "union"],
    );
    for (const name of ["secondInput", "swapSides", "ignoreWhitespace", "ignoreCase", "dedupe"]) {
      assert.equal(byName.get(name).inline, false, `${name} should have inline: false`);
    }
    assert.equal(byName.get("dedupe").defaultValue, "yes");
  });

  it("computes intersection, differences, symmetricDiff, and union with dedupe=yes default", () => {
    const a = "A\nB\nB\nC";
    const b = "B\nD";

    assert.equal(runCmd(compareTextListsCommand, a, { mode: "intersection", secondInput: b }).output, "B");
    assert.equal(runCmd(compareTextListsCommand, a, { mode: "diffFirstOnly", secondInput: b }).output, "A\nC");
    assert.equal(runCmd(compareTextListsCommand, a, { mode: "diffSecondOnly", secondInput: b }).output, "D");
    assert.equal(runCmd(compareTextListsCommand, a, { mode: "symmetricDiff", secondInput: b }).output, "A\nC\nD");
    assert.equal(runCmd(compareTextListsCommand, a, { mode: "union", secondInput: b }).output, "A\nB\nC\nD");
  });

  it("falls back to ctx.clipboard when secondInput is empty", () => {
    const res = runCmd(compareTextListsCommand, "A\nB\nC", { mode: "intersection", secondInput: "" }, "B\nD");
    assert.equal(res.output, "B");
  });

  it("supports swapSides, dedupe=no, ignoreWhitespace, and ignoreCase", () => {
    assert.equal(
      runCmd(compareTextListsCommand, "A\nB\nB\nC", { mode: "intersection", secondInput: "B\nD", dedupe: "no" }).output,
      "B\nB",
    );
    assert.equal(
      runCmd(compareTextListsCommand, "A\nB\nB\nC", { mode: "union", secondInput: "B\nD", dedupe: "no" }).output,
      "A\nB\nB\nC\nB\nD",
    );
    assert.equal(
      runCmd(compareTextListsCommand, "A\nB\nC", { mode: "diffFirstOnly", secondInput: "B\nD", swapSides: "yes" })
        .output,
      "D",
    );
    assert.equal(
      runCmd(compareTextListsCommand, "  Hello   World \nFoo", {
        mode: "intersection",
        secondInput: "hello world\nbar",
        ignoreWhitespace: "yes",
        ignoreCase: "yes",
      }).output,
      "  Hello   World ",
    );
  });

  it("handles unifiedDiff for identical, normalized-identical, and differing texts", () => {
    const same = runCmd(compareTextListsCommand, "alpha\nbeta", { mode: "unifiedDiff", secondInput: "alpha\nbeta" });
    assert.match(same.output, /no changes/i);
    assert.match(same.message, /no changes/i);

    const sameNormalized = runCmd(compareTextListsCommand, "  Alpha \nBeta", {
      mode: "unifiedDiff",
      secondInput: "alpha\nbeta",
      ignoreWhitespace: "yes",
      ignoreCase: "yes",
    });
    assert.match(sameNormalized.output, /no changes/i);

    const diff = runCmd(compareTextListsCommand, "a\nb\nc", { mode: "unifiedDiff", secondInput: "a\nB\nc" });
    assert.match(diff.output, /^-b$/m);
    assert.match(diff.output, /^\+B$/m);
    assert.match(diff.message, /\+1 \/ -1/);
  });

  it("includes an explicit large-input summary notice in result.warning when linesA * linesB > 2_000_000", () => {
    const linesA = Array.from({ length: 1500 }, (_, i) => `item-${i}`);
    const linesB = [...linesA];
    linesB[500] = "item-500-mod";

    const res = runCmd(compareTextListsCommand, linesA.join("\n"), {
      mode: "unifiedDiff",
      secondInput: linesB.join("\n"),
    });
    assert.ok(res.warning, "expected large-input warning");
    assert.match(res.warning, /large input/i);
    assert.match(res.warning, /summary/i);
    assert.match(res.output, /^-item-500$/m);
    assert.match(res.output, /^\+item-500-mod$/m);
  });
});

describe("multiFindReplaceCommand", () => {
  it("matches exact command metadata and parameter specs", () => {
    assert.equal(multiFindReplaceCommand.id, "textPowerTools.multiFindReplace");
    assert.equal(multiFindReplaceCommand.cliName, "cmd-multi-find-replace");
    assert.equal(multiFindReplaceCommand.title, "Multi-Step Find & Replace");
    assert.equal(multiFindReplaceCommand.category, "Sanitize");
    assert.equal(multiFindReplaceCommand.lineBased, false);

    const byName = new Map(multiFindReplaceCommand.parameters.map((p) => [p.name, p]));
    assert.equal(byName.get("rules").required, true);
    assert.equal(byName.get("ruleSeparator").inline, false);
    assert.equal(byName.get("ruleSeparator").defaultValue, "=>");
    assert.deepEqual(
      byName.get("mode").options.map((o) => o.value),
      ["literal", "literalInsensitive", "regex", "regexInsensitive"],
    );
  });

  it("executes rules sequentially and ignores blank lines", () => {
    const res = runCmd(multiFindReplaceCommand, "a x a", {
      rules: "a => b\n\n  \nb => c\n",
      mode: "literal",
    });
    assert.equal(res.output, "c x c");
    assert.match(res.message, /2 rules/);
  });

  it("supports custom separator, deletions, literalInsensitive, regex, and regexInsensitive", () => {
    assert.equal(
      runCmd(multiFindReplaceCommand, "foo bar", {
        rules: "foo -> baz\nbar -> ",
        ruleSeparator: "->",
        mode: "literal",
      }).output,
      "baz ",
    );
    assert.equal(
      runCmd(multiFindReplaceCommand, "Hello hello", {
        rules: "hello => hi",
        mode: "literalInsensitive",
      }).output,
      "hi hi",
    );
    assert.equal(
      runCmd(multiFindReplaceCommand, "id-123 id-456", {
        rules: "id-(\\d+) => #$1\n#(\\d+) => [$1]",
        mode: "regex",
      }).output,
      "[123] [456]",
    );
    assert.equal(
      runCmd(multiFindReplaceCommand, "ABC abc", {
        rules: "abc => z",
        mode: "regexInsensitive",
      }).output,
      "z z",
    );
  });

  it("throws errors naming 1-based rule number on missing separator or invalid regex", () => {
    assert.throws(
      () => runCmd(multiFindReplaceCommand, "hello", { rules: "a => b\nbad rule without sep", mode: "literal" }),
      /Rule 2:.*missing separator/,
    );
    assert.throws(
      () => runCmd(multiFindReplaceCommand, "hello", { rules: "a => b\n\n[unclosed => x", mode: "regex" }),
      /Rule 2:.*invalid regex/,
    );
    assert.throws(
      () => runCmd(multiFindReplaceCommand, "hello", { rules: "=> x", mode: "literal" }),
      /Rule 1:.*empty/,
    );
    assert.throws(
      () => runCmd(multiFindReplaceCommand, "hello", { rules: "   \n  ", mode: "literal" }),
      /At least one/,
    );
  });
});

describe("applyTemplateCommand", () => {
  it("matches exact command metadata", () => {
    assert.equal(applyTemplateCommand.id, "textPowerTools.applyTemplate");
    assert.equal(applyTemplateCommand.cliName, "cmd-apply-template");
    assert.equal(applyTemplateCommand.title, "Apply Variable Template");
    assert.equal(applyTemplateCommand.category, "Format");
    assert.equal(applyTemplateCommand.lineBased, true);
    assert.equal(applyTemplateCommand.parameters[0].name, "template");
    assert.equal(applyTemplateCommand.parameters[0].required, true);
  });

  it("substitutes all supported template variables", () => {
    const res = runCmd(applyTemplateCommand, "  Alpha  \nbeta", {
      template: "{{n}}/{{count}} (idx={{index}}, idx0={{index0}}): raw=[{{line}}] trim=[{{trimmed}}] up=[{{upper}}] lo=[{{lower}}]",
    });
    assert.equal(
      res.output,
      [
        "1/2 (idx=1, idx0=0): raw=[  Alpha  ] trim=[Alpha] up=[  ALPHA  ] lo=[  alpha  ]",
        "2/2 (idx=2, idx0=1): raw=[beta] trim=[beta] up=[BETA] lo=[beta]",
      ].join("\n"),
    );
  });

  it("preserves CRLF and trailing newline via lineBased normalization", () => {
    const res = runCmd(applyTemplateCommand, "one\r\ntwo\r\n", { template: "{{n}}. {{line}}" });
    assert.equal(res.output, "1. one\r\n2. two\r\n");
  });

  it("throws clear error with variable name and 1-based character position for unknown variable", () => {
    assert.throws(
      () => runCmd(applyTemplateCommand, "a", { template: "{{foo}}" }),
      (err) => {
        assert.match(err.message, /foo/);
        assert.match(err.message, /position 1/);
        return true;
      },
    );
    assert.throws(
      () => runCmd(applyTemplateCommand, "a", { template: "prefix {{foo}} suffix" }),
      (err) => {
        assert.match(err.message, /foo/);
        assert.match(err.message, /position 8/);
        return true;
      },
    );
    assert.throws(
      () => runCmd(applyTemplateCommand, "a", { template: "x {{}}" }),
      /position 3/,
    );
  });

  it("performs single-pass replacement without re-evaluating substituted content", () => {
    const payload = "{{n}} {{foo}} ${process.exit(1)}";
    const res = runCmd(applyTemplateCommand, payload, { template: "[{{index}}] {{line}}" });
    assert.equal(res.output, `[1] ${payload}`);
  });
});
