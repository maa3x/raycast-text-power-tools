const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const caseRegistry = require("../src/lib/registry/case.ts");
const { detectSourceSelectiveCase } = require("../src/lib/transforms/caseAndText.ts");
const formatRegistry = require("../src/lib/registry/format.ts");
const joinSplitRegistry = require("../src/lib/registry/joinSplit.ts");
const { DEFAULT_SETTINGS } = require("../src/lib/types.ts");

function run(cmd, input, params = {}, settings = {}) {
  return cmd.execute({
    input,
    clipboard: "",
    params,
    settings: { ...DEFAULT_SETTINGS, ...settings },
  });
}

describe("Registry metadata & exports", () => {
  it("exports all CASE_COMMANDS with cliName, category ChangeCase, and matching named exports", () => {
    const expected = [
      ["changeCaseCommand", "textPowerTools.changeCase", "cmd-change-case"],
      ["convertCaseToCaseCommand", "textPowerTools.convertCaseToCase", "cmd-convert-case-to-case"],
      ["slugifyCommand", "textPowerTools.slugify", "cmd-slugify"],
      ["separateWordsCommand", "textPowerTools.separateWords", "cmd-separate-words"],
      ["reverseTextCommand", "textPowerTools.reverseText", "cmd-reverse-text"],
      ["repeatTextCommand", "textPowerTools.repeatText", "cmd-repeat-text"],
    ];
    assert.equal(caseRegistry.CASE_COMMANDS.length, expected.length);
    for (const [exportName, id, cliName] of expected) {
      const cmd = caseRegistry[exportName];
      assert.ok(cmd, `Missing export ${exportName}`);
      assert.equal(cmd.id, id);
      assert.equal(cmd.cliName, cliName);
      assert.equal(cmd.category, "ChangeCase");
      assert.ok(caseRegistry.CASE_COMMANDS.includes(cmd));
    }
    assert.equal((caseRegistry.slugifyCommand.parameters ?? []).length, 0);
    assert.equal((caseRegistry.reverseTextCommand.parameters ?? []).length, 0);
    assert.equal(caseRegistry.repeatTextCommand.lineBased, false);
  });

  it("exports all FORMAT_COMMANDS with cliName, category Format, and matching named exports", () => {
    const expected = [
      ["commaizeNumbersCommand", "textPowerTools.commaizeNumbers", "cmd-commaize-numbers"],
      ["formatContentAsTableCommand", "textPowerTools.formatContentAsTable", "cmd-format-content-as-table"],
      ["toggleQuotesBracketsCommand", "textPowerTools.toggleQuotesBrackets", "cmd-toggle-quotes-brackets"],
      ["padEqualizeLinesCommand", "textPowerTools.padEqualizeLines", "cmd-pad-equalize-lines"],
      ["affixLinesCommand", "textPowerTools.affixLines", "cmd-affix-lines"],
      ["alignToSeparatorCommand", "textPowerTools.alignToSeparator", "cmd-align-to-separator"],
      ["linesToListCommand", "textPowerTools.linesToList", "cmd-lines-to-list"],
    ];
    assert.equal(formatRegistry.FORMAT_COMMANDS.length, expected.length);
    for (const [exportName, id, cliName] of expected) {
      const cmd = formatRegistry[exportName];
      assert.ok(cmd, `Missing export ${exportName}`);
      assert.equal(cmd.id, id);
      assert.equal(cmd.cliName, cliName);
      assert.equal(cmd.category, "Format");
      assert.ok(formatRegistry.FORMAT_COMMANDS.includes(cmd));
    }
  });

  it("exports all JOIN_SPLIT_COMMANDS with cliName, category JoinSplit, and matching named exports", () => {
    const expected = [
      ["splitLinesCommand", "textPowerTools.splitLines", "cmd-split-lines"],
      ["joinLinesCommand", "textPowerTools.joinLines", "cmd-join-lines"],
    ];
    assert.equal(joinSplitRegistry.JOIN_SPLIT_COMMANDS.length, expected.length);
    for (const [exportName, id, cliName] of expected) {
      const cmd = joinSplitRegistry[exportName];
      assert.ok(cmd, `Missing export ${exportName}`);
      assert.equal(cmd.id, id);
      assert.equal(cmd.cliName, cliName);
      assert.equal(cmd.category, "JoinSplit");
      assert.ok(joinSplitRegistry.JOIN_SPLIT_COMMANDS.includes(cmd));
    }
  });
});

describe("CASE_COMMANDS", () => {
  const {
    changeCaseCommand,
    convertCaseToCaseCommand,
    slugifyCommand,
    separateWordsCommand,
    reverseTextCommand,
    repeatTextCommand,
  } = caseRegistry;

  it("changeCase supports all 13 modes including lowerCase, upperCase, and pascalSnakeCase", () => {
    assert.equal(run(changeCaseCommand, "fooBarBaz", { caseType: "pascalSnakeCase" }).output, "Foo_Bar_Baz");
    assert.equal(run(changeCaseCommand, "hello world", { caseType: "camelCase" }).output, "helloWorld");
    assert.equal(run(changeCaseCommand, "hello_world", { caseType: "pascalCase" }).output, "HelloWorld");
    assert.equal(run(changeCaseCommand, "helloWorld", { caseType: "snakeCase" }).output, "hello_world");
    assert.equal(run(changeCaseCommand, "helloWorld", { caseType: "dashCase" }).output, "hello-world");
    assert.equal(run(changeCaseCommand, "helloWorld", { caseType: "constantCase" }).output, "HELLO_WORLD");
    assert.equal(run(changeCaseCommand, "helloWorld", { caseType: "dotCase" }).output, "hello.world");
    assert.equal(run(changeCaseCommand, "the quick brown fox", { caseType: "titleCase" }).output, "The Quick Brown Fox");
    assert.equal(run(changeCaseCommand, "HELLO WORLD", { caseType: "sentenceCase" }).output, "Hello world");
    assert.equal(run(changeCaseCommand, "Hello WORLD!", { caseType: "lowerCase" }).output, "hello world!");
    assert.equal(run(changeCaseCommand, "Hello world!", { caseType: "upperCase" }).output, "HELLO WORLD!");
    assert.equal(run(changeCaseCommand, "AbC dE", { caseType: "swapCase" }).output, "aBc De");
    const sponge = run(changeCaseCommand, "Hello World", { caseType: "spongeCase" }).output;
    assert.equal(sponge.toLowerCase(), "hello world");
    assert.equal(run(changeCaseCommand, "", { caseType: "pascalSnakeCase" }).output, "");
    assert.equal(run(changeCaseCommand, "fooBar\r\nbazQux", { caseType: "snakeCase" }).output, "foo_bar\nbaz_qux");
  });

  it("convertCaseToCase selectively converts snakeCase without touching prose, URLs, or other cases", () => {
    const input =
      "const user_id = 1; // Foo_Bar BAR_BAZ _foo_bar foo_bar_ foo_barBaz fooBar https://example.com/my_path";
    const out = run(convertCaseToCaseCommand, input, {
      fromCase: "snakeCase",
      toCase: "camelCase",
    }).output;
    assert.equal(
      out,
      "const userId = 1; // Foo_Bar BAR_BAZ _foo_bar foo_bar_ foo_barBaz fooBar https://example.com/my_path",
    );
  });

  it("detectSourceSelectiveCase detects each casing, ignores URLs, and falls back to snakeCase", () => {
    assert.equal(detectSourceSelectiveCase("const user_id = first_name + last_name;"), "snakeCase");
    assert.equal(detectSourceSelectiveCase("const userId = firstName + lastName;"), "camelCase");
    assert.equal(detectSourceSelectiveCase("class UserProfile extends BaseModel {}"), "pascalCase");
    assert.equal(detectSourceSelectiveCase("background-color primary-button-lg"), "kebabCase");
    assert.equal(detectSourceSelectiveCase("MAX_RETRY_COUNT DEFAULT_TIMEOUT"), "constantCase");
    assert.equal(detectSourceSelectiveCase("app.server.port app.db.host"), "dotCase");
    assert.equal(detectSourceSelectiveCase("User_Profile Base_Model"), "pascalSnakeCase");
    assert.equal(detectSourceSelectiveCase("Visit https://example.com/foo_bar_baz today"), "snakeCase");
    assert.equal(detectSourceSelectiveCase("Visit https://example.com/foo_bar_baz with userId"), "camelCase");
    assert.equal(detectSourceSelectiveCase("plain lowercase sentence"), "snakeCase");
    assert.equal(detectSourceSelectiveCase(""), "snakeCase");
  });

  it("convertCaseToCase supports camelCase, pascalCase, constantCase, kebabCase, dotCase, and pascalSnakeCase", () => {
    assert.equal(
      run(convertCaseToCaseCommand, "const myVar = getHTTPResponse() + FooBar + foo_barBaz;", {
        fromCase: "camelCase",
        toCase: "snakeCase",
      }).output,
      "const my_var = get_http_response() + FooBar + foo_barBaz;",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "class MyService handles HTTPServer APIs and URLs; Foo_Bar stays.", {
        fromCase: "pascalCase",
        toCase: "kebabCase",
      }).output,
      "class my-service handles http-server APIs and URLs; Foo_Bar stays.",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "const MAX_RETRY_COUNT = 3; // FOO FOO_bar _FOO_BAR", {
        fromCase: "constantCase",
        toCase: "camelCase",
      }).output,
      "const maxRetryCount = 3; // FOO FOO_bar _FOO_BAR",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "border-radius: 4px; --dry-run https://my-site.com/a-b", {
        fromCase: "kebabCase",
        toCase: "camelCase",
      }).output,
      "borderRadius: 4px; --dry-run https://my-site.com/a-b",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "Use config.db.host. Skip https://api.example.com/foo.bar and foo.bar.Baz.", {
        fromCase: "dotCase",
        toCase: "snakeCase",
      }).output,
      "Use config_db_host. Skip https://api.example.com/foo.bar and foo.bar.Baz.",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "Foo_Bar_Baz and A_B and FOO_BAR and foo_bar", {
        fromCase: "pascalSnakeCase",
        toCase: "pascalCase",
      }).output,
      "FooBarBaz and A_B and FOO_BAR and foo_bar",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "foo_bar baz", { fromCase: "snakeCase", toCase: "pascalSnakeCase" }).output,
      "Foo_Bar baz",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "foo_bar baz", { fromCase: "snakeCase", toCase: "snakeCase" }).output,
      "foo_bar baz",
    );

    assert.equal(
      run(convertCaseToCaseCommand, "line_one\r\nline_two", { fromCase: "snakeCase", toCase: "dotCase" }).output,
      "line.one\nline.two",
    );

    assert.equal(run(convertCaseToCaseCommand, "", { fromCase: "snakeCase", toCase: "camelCase" }).output, "");
  });

  it("slugify, separateWords, reverseText, and repeatText work as expected", () => {
    assert.equal(run(slugifyCommand, "Café & Łódź — 2026!").output, "cafe-lodz-2026");
    assert.equal(run(separateWordsCommand, "fooBar_baz", { separator: "space" }).output, "foo Bar baz");
    assert.equal(run(separateWordsCommand, "fooBar_baz", { separator: "forwardSlash" }).output, "foo/Bar/baz");
    assert.equal(run(separateWordsCommand, "fooBar_baz", { separator: "backslash" }).output, "foo\\Bar\\baz");
    assert.equal(run(reverseTextCommand, "a👩‍💻e\u0301").output, "e\u0301👩‍💻a");
    assert.equal(run(repeatTextCommand, "ab\n", { repeatCount: "3" }).output, "ab\nab\nab\n");
    assert.throws(() => run(repeatTextCommand, "ab", { repeatCount: "1" }), /at least 2/);
    assert.throws(() => run(repeatTextCommand, "ab", { repeatCount: "xyz" }), /valid integer/);
  });
});

describe("FORMAT_COMMANDS", () => {
  const {
    commaizeNumbersCommand,
    formatContentAsTableCommand,
    toggleQuotesBracketsCommand,
    padEqualizeLinesCommand,
    affixLinesCommand,
    alignToSeparatorCommand,
  } = formatRegistry;

  it("commaizeNumbers adds and removes separators", () => {
    assert.equal(run(commaizeNumbersCommand, "1234567 and -9876.54").output, "1,234,567 and -9,876.54");
    assert.equal(
      run(commaizeNumbersCommand, "1000000", { mode: "add", separator: "_" }).output,
      "1_000_000",
    );
    assert.equal(
      run(commaizeNumbersCommand, "1 234 567", { mode: "remove", separator: " " }).output,
      "1234567",
    );
  });

  it("formatContentAsTable handles padded, compact, TSV, RFC-4180 CSV, and markdown tables", () => {
    assert.equal(
      run(formatContentAsTableCommand, "a|long\r\nbb|c", { delimiter: "|", padding: "padded" }).output,
      "a  | long\nbb | c",
    );
    assert.equal(
      run(formatContentAsTableCommand, "a|long\nbb|c", { delimiter: "|", padding: "compact" }).output,
      "a |long\nbb|c",
    );
    assert.equal(
      run(formatContentAsTableCommand, "a\tlong\nbb\tc", { delimiter: "\\t", padding: "padded" }).output,
      "a \tlong\nbb\tc",
    );

    const csv = 'name,note\r\n"Doe, John","said ""hi"""\r\nAlice,"line1\nline2"';
    assert.equal(
      run(formatContentAsTableCommand, csv, { delimiter: ",", padding: "markdown" }).output,
      [
        "| name      | note        |",
        "| --------- | ----------- |",
        '| Doe, John | said "hi"   |',
        "| Alice     | line1 line2 |",
      ].join("\n"),
    );

    // Pipe inside CSV cell is escaped in markdown mode
    assert.equal(
      run(formatContentAsTableCommand, 'a,b\n"x|y",z', { delimiter: ",", padding: "markdown" }).output,
      ["| a    | b   |", "| ---- | --- |", "| x\\|y | z   |"].join("\n"),
    );

    // Unequal columns and single row
    assert.equal(
      run(formatContentAsTableCommand, "h1|h2\na", { delimiter: "|", padding: "markdown" }).output,
      ["| h1  | h2  |", "| --- | --- |", "| a   |     |"].join("\n"),
    );

    assert.equal(run(formatContentAsTableCommand, "", { delimiter: ",", padding: "markdown" }).output, "");
    assert.throws(
      () => run(formatContentAsTableCommand, 'a,"unclosed', { delimiter: ",", padding: "padded" }),
      /Unclosed quoted field/,
    );
  });

  it("toggleQuotesBrackets handles escaped quotes, cycling, contractions, and all bracket modes", () => {
    const singleEscaped = `'it\\'s "great"'`;
    const doubled = run(toggleQuotesBracketsCommand, singleEscaped, { mode: "quotesSingleDouble" }).output;
    assert.equal(doubled, `"it's \\"great\\""`);
    const roundTripped = run(toggleQuotesBracketsCommand, doubled, { mode: "quotesSingleDouble" }).output;
    assert.equal(roundTripped, singleEscaped);

    assert.equal(
      run(toggleQuotesBracketsCommand, `const a = 'one'; const b = "two";`, { mode: "quotesSingleDouble" }).output,
      `const a = "one"; const b = 'two';`,
    );

    // Escaped trailing backslash before closing quote
    assert.equal(
      run(toggleQuotesBracketsCommand, `"path\\\\"`, { mode: "quotesSingleDouble" }).output,
      `'path\\\\'`,
    );

    // Contractions across lines must not pair into a string
    assert.equal(
      run(toggleQuotesBracketsCommand, "don't\ncan't \"ok\"", { mode: "quotesSingleDouble" }).output,
      "don't\ncan't 'ok'",
    );

    // Cycle: ' -> " -> ` -> '
    const c1 = run(toggleQuotesBracketsCommand, `'hi'`, { mode: "quotesCycle" }).output;
    const c2 = run(toggleQuotesBracketsCommand, c1, { mode: "quotesCycle" }).output;
    const c3 = run(toggleQuotesBracketsCommand, c2, { mode: "quotesCycle" }).output;
    assert.equal(c1, `"hi"`);
    assert.equal(c2, "`hi`");
    assert.equal(c3, `'hi'`);

    // Multiline backtick string cycles safely
    assert.equal(run(toggleQuotesBracketsCommand, "`a\nb`", { mode: "quotesCycle" }).output, "'a\nb'");

    // Brackets
    assert.equal(run(toggleQuotesBracketsCommand, "(a)[b]", { mode: "bracketsRoundSquare" }).output, "[a](b)");
    assert.equal(run(toggleQuotesBracketsCommand, "[a]{b}", { mode: "bracketsSquareCurly" }).output, "{a}[b]");
    assert.equal(run(toggleQuotesBracketsCommand, "(a){b}", { mode: "bracketsRoundCurly" }).output, "{a}(b)");
    assert.equal(run(toggleQuotesBracketsCommand, "<a>[b]", { mode: "bracketsAngle" }).output, "[a]<b>");
  });

  it("padEqualizeLines handles padStart/padEnd validation, equalize modes, graphemes, and defaultPadString", () => {
    assert.equal(
      run(padEqualizeLinesCommand, "a\r\nbb", { mode: "padStart", length: "4" }, { defaultPadString: "0" }).output,
      "000a\n00bb",
    );
    assert.equal(
      run(padEqualizeLinesCommand, "a\nbb", { mode: "padEnd", length: "4", padString: "." }).output,
      "a...\nbb..",
    );
    assert.equal(
      run(padEqualizeLinesCommand, "a\n😀\nhello", { mode: "equalizeLeft", length: "ignored" }).output,
      "a    \n😀    \nhello",
    );
    assert.equal(
      run(padEqualizeLinesCommand, "a\ne\u0301\nhello", { mode: "equalizeRight" }).output,
      "    a\n    e\u0301\nhello",
    );
    assert.equal(
      run(padEqualizeLinesCommand, "a\nhello", { mode: "equalizeCenter", padString: "-" }).output,
      "--a--\nhello",
    );
    assert.equal(
      run(padEqualizeLinesCommand, "ab\nhello", { mode: "equalizeCenter", padString: "." }).output,
      ".ab..\nhello",
    );
    assert.equal(run(padEqualizeLinesCommand, "", { mode: "equalizeCenter" }).output, "");
    assert.throws(() => run(padEqualizeLinesCommand, "a", { mode: "padStart", length: "" }), /required/);
    assert.throws(() => run(padEqualizeLinesCommand, "a", { mode: "padEnd", length: "-2" }), /negative/);
    assert.throws(() => run(padEqualizeLinesCommand, "a", { mode: "padStart", length: "3.5" }), /valid integer/);
  });

  it("affixLines supports prefix, suffix, both, and wrap modes", () => {
    assert.equal(run(affixLinesCommand, "a\r\nb", { mode: "prefix", prefix: "- " }).output, "- a\n- b");
    assert.equal(run(affixLinesCommand, "a\nb", { mode: "suffix", prefix: ";" }).output, "a;\nb;");
    assert.equal(run(affixLinesCommand, "a\nb", { mode: "both", prefix: "*" }).output, "*a*\n*b*");
    assert.equal(run(affixLinesCommand, "a\nb", { mode: "wrap", prefix: "<", suffix: ">" }).output, "<a>\n<b>");
  });

  it("alignToSeparator preserves leading indentation, handles first/all and padded/compact, and skips non-matching lines", () => {
    const input = ["  a = 1", "  longKey = 2", "// comment line", "    deep = 3", "empty = "].join("\r\n");
    assert.equal(
      run(alignToSeparatorCommand, input, { separator: "=", occurrence: "first", padding: "padded" }).output,
      ["  a       = 1", "  longKey = 2", "// comment line", "    deep  = 3", "empty     ="].join("\n"),
    );

    assert.equal(
      run(alignToSeparatorCommand, "a=1=foo\nlonger=22=bar\nplain", {
        separator: "=",
        occurrence: "all",
        padding: "compact",
      }).output,
      "a     =1 =foo\nlonger=22=bar\nplain",
    );

    assert.equal(run(alignToSeparatorCommand, "", { separator: "=" }).output, "");
    assert.throws(() => run(alignToSeparatorCommand, "a=b", { separator: "" }), /empty/);
  });
});

describe("JOIN_SPLIT_COMMANDS", () => {
  const { splitLinesCommand, joinLinesCommand } = joinSplitRegistry;

  it("splitLines handles bySeparator, everyNthLine, atMaxLengthWord, and atMaxLengthHard", () => {
    assert.equal(
      run(splitLinesCommand, "a,b\r\nc,d", { mode: "bySeparator", value: "," }).output,
      "a\nb\nc\nd",
    );
    assert.throws(() => run(splitLinesCommand, "a,b", { mode: "bySeparator", value: "" }), /empty/);

    assert.equal(
      run(splitLinesCommand, "1\n2\n3\n4\n5", { mode: "everyNthLine", value: "2" }).output,
      "1\n2\n\n3\n4\n\n5",
    );
    assert.equal(
      run(splitLinesCommand, "1\n2\n3\n4", { mode: "everyNthLine", value: "2" }).output,
      "1\n2\n\n3\n4",
    );
    assert.equal(run(splitLinesCommand, "", { mode: "everyNthLine", value: "2" }).output, "");
    assert.throws(() => run(splitLinesCommand, "1\n2", { mode: "everyNthLine", value: "0" }), /positive integer/);

    assert.equal(
      run(splitLinesCommand, "the quick brown fox jumps", { mode: "atMaxLengthWord", value: "10" }).output,
      "the quick\nbrown fox\njumps",
    );
    assert.equal(
      run(splitLinesCommand, "supercalifragilistic end", { mode: "atMaxLengthWord", value: "5" }).output,
      "supercalifragilistic\nend",
    );
    assert.equal(run(splitLinesCommand, "short", { mode: "atMaxLengthWord", value: "10" }).output, "short");

    assert.equal(
      run(splitLinesCommand, "a👩‍💻e\u0301bc\n", { mode: "atMaxLengthHard", value: "2" }).output,
      "a👩‍💻\ne\u0301b\nc\n",
    );
    assert.throws(() => run(splitLinesCommand, "abc", { mode: "atMaxLengthHard", value: "abc" }), /valid integer/);
  });

  it("joinLines handles withSeparator, everyNthLine, and forMinLength", () => {
    assert.equal(
      run(joinLinesCommand, "a\r\nb\r\nc", { mode: "withSeparator" }).output,
      "a b c",
    );
    assert.equal(
      run(joinLinesCommand, "a\nb\nc", { mode: "withSeparator", separator: "" }).output,
      "abc",
    );
    assert.equal(
      run(joinLinesCommand, "a\nb\nc\nd\ne", { mode: "everyNthLine", separator: ", ", countOrLength: "2" }).output,
      "a, b\nc, d\ne",
    );
    assert.equal(
      run(joinLinesCommand, "a\nb\nc", { mode: "everyNthLine", separator: ", ", countOrLength: "1" }).output,
      "a\nb\nc",
    );
    assert.throws(
      () => run(joinLinesCommand, "a\nb", { mode: "everyNthLine", countOrLength: "" }),
      /positive integer/,
    );

    assert.equal(
      run(joinLinesCommand, "hi\nthere\nthis is long enough\nx", {
        mode: "forMinLength",
        separator: " ",
        countOrLength: "10",
      }).output,
      "hi there this is long enough\nx",
    );
    assert.equal(
      run(joinLinesCommand, "😀\n😀\n😀\nx", {
        mode: "forMinLength",
        separator: "",
        countOrLength: "2",
      }).output,
      "😀😀\n😀x",
    );
    assert.equal(run(joinLinesCommand, "", { mode: "forMinLength", countOrLength: "5" }).output, "");
    assert.throws(
      () => run(joinLinesCommand, "a\nb", { mode: "forMinLength", countOrLength: "0" }),
      /positive integer/,
    );
  });
});
