const { describe, it } = require("node:test");
const assert = require("node:assert/strict");

const { runDefinition } = require("../src/lib/execute.ts");
const { countGraphemes } = require("../src/lib/text.ts");
const { DEFAULT_SETTINGS } = require("../src/lib/types.ts");

const sanitizeRegistry = require("../src/lib/registry/sanitize.ts");
const extractRegistry = require("../src/lib/registry/extract.ts");
const filterRegistry = require("../src/lib/registry/filter.ts");

const {
  SANITIZE_COMMANDS,
  trimLinesCommand,
  cleanWhitespaceCommand,
  sanitizeTextCommand,
  unicodeNormalizeCommand,
  truncateLinesCommand,
  redactObfuscateCommand,
} = sanitizeRegistry;

const { EXTRACT_COMMANDS, extractInformationCommand, extractPatternsCommand } = extractRegistry;

const {
  FILTER_COMMANDS,
  filterLinesIncludeCommand,
  filterLinesExcludeCommand,
  clearFilterHistoryCommand,
} = filterRegistry;

const {
  trimLines,
  cleanWhitespace,
  sanitizeText,
  unicodeNormalizeLines,
  truncateLines,
  redactObfuscate,
} = require("../src/lib/transforms/sanitize.ts");

const { extractInformation, extractPatterns } = require("../src/lib/transforms/extract.ts");
const { filterLines } = require("../src/lib/transforms/filter.ts");

function run(cmd, input, params = {}, settings = DEFAULT_SETTINGS) {
  return runDefinition(cmd, { input, clipboard: "", params, settings });
}

describe("registry metadata", () => {
  it("exports all SANITIZE_COMMANDS with explicit cmd-* cliName and category Sanitize", () => {
    assert.equal(SANITIZE_COMMANDS.length, 7);
    const expected = [
      ["trimLinesCommand", "textPowerTools.trimLines", "cmd-trim-lines"],
      ["cleanWhitespaceCommand", "textPowerTools.cleanWhitespace", "cmd-clean-whitespace"],
      ["sanitizeTextCommand", "textPowerTools.sanitizeText", "cmd-sanitize-text"],
      ["unicodeNormalizeCommand", "textPowerTools.unicodeNormalize", "cmd-unicode-normalize"],
      ["truncateLinesCommand", "textPowerTools.truncateLines", "cmd-truncate-lines"],
      ["redactObfuscateCommand", "textPowerTools.redactObfuscate", "cmd-redact-obfuscate"],
      ["findReplaceCommand", "textPowerTools.findReplace", "cmd-find-replace"],
    ];
    for (const [exportName, id, cliName] of expected) {
      const cmd = sanitizeRegistry[exportName];
      assert.ok(cmd, `missing export ${exportName}`);
      assert.equal(cmd.id, id);
      assert.equal(cmd.cliName, cliName);
      assert.equal(cmd.category, "Sanitize");
      assert.ok(SANITIZE_COMMANDS.includes(cmd));
    }
    assert.equal(cleanWhitespaceCommand.lineBased, false);
  });

  it("exports all EXTRACT_COMMANDS with explicit cmd-* cliName, category Extract, and preserved historyKeys", () => {
    assert.equal(EXTRACT_COMMANDS.length, 3);
    assert.equal(extractInformationCommand.id, "textPowerTools.extractInformation");
    assert.equal(extractInformationCommand.cliName, "cmd-extract-information");
    assert.equal(extractInformationCommand.category, "Extract");
    assert.equal(extractInformationCommand.parameters[0].historyKey, "history.extractInfo-filter");
    assert.equal(extractInformationCommand.parameters[1].historyKey, "history.extractInfo-replacement");

    assert.equal(extractPatternsCommand.id, "textPowerTools.extractPatterns");
    assert.equal(extractPatternsCommand.cliName, "cmd-extract-patterns");
    assert.equal(extractPatternsCommand.category, "Extract");

    assert.equal(extractRegistry.regexTesterCommand.id, "textPowerTools.regexTester");
    assert.equal(extractRegistry.regexTesterCommand.cliName, "cmd-regex-tester");
    assert.equal(extractRegistry.regexTesterCommand.category, "Extract");
  });

  it("exports all FILTER_COMMANDS with explicit cmd-* cliName, category Filter, and preserved historyKeys", () => {
    assert.equal(FILTER_COMMANDS.length, 3);
    assert.equal(filterLinesIncludeCommand.id, "textPowerTools.filterLinesInclude");
    assert.equal(filterLinesIncludeCommand.cliName, "cmd-filter-lines-include");
    assert.equal(filterLinesIncludeCommand.category, "Filter");
    assert.equal(filterLinesIncludeCommand.parameters[0].historyKey, "history.filterText-string");

    assert.equal(filterLinesExcludeCommand.id, "textPowerTools.filterLinesExclude");
    assert.equal(filterLinesExcludeCommand.cliName, "cmd-filter-lines-exclude");
    assert.equal(filterLinesExcludeCommand.category, "Filter");
    assert.equal(filterLinesExcludeCommand.parameters[0].historyKey, "history.filterText-string");

    assert.equal(clearFilterHistoryCommand.id, "textPowerTools.clearFilterHistory");
    assert.equal(clearFilterHistoryCommand.cliName, "cmd-clear-filter-history");
    assert.equal(clearFilterHistoryCommand.category, "Filter");
    assert.equal(clearFilterHistoryCommand.kind, "clearHistory");
    assert.equal(clearFilterHistoryCommand.parameters, undefined);
    assert.deepEqual(clearFilterHistoryCommand.historyKeys, [
      "history.filterText-string",
      "history.extractInfo-filter",
      "history.extractInfo-replacement",
    ]);
  });
});

describe("trimLines", () => {
  it("trims both, start, and end directions", () => {
    assert.equal(trimLines("  a  \n\tb\t", "both"), "a\nb");
    assert.equal(trimLines("  a  \n\tb\t", "start"), "a  \nb\t");
    assert.equal(trimLines("  a  \n\tb\t", "end"), "  a\n\tb");
    assert.equal(trimLines("", "both"), "");
  });

  it("preserves CRLF and trailing newline via runDefinition", () => {
    const res = run(trimLinesCommand, "  a  \r\n  b  \r\n", { direction: "both" });
    assert.equal(res.output, "a\r\nb\r\n");
  });
});

describe("cleanWhitespace", () => {
  it("handles collapse and removal modes without restoring trailing newlines on newline-removal modes", () => {
    assert.equal(cleanWhitespace("a   \t  b\nc\td", "collapseSpaces"), "a b\nc d");
    assert.equal(cleanWhitespace("a   b\r\nc   d\r\n", "collapseSpaces"), "a b\r\nc d\r\n");
    assert.equal(cleanWhitespace("a  \n  b\r\n\tc\r\n", "collapseAll"), "a b c ");
    assert.equal(cleanWhitespace("a b\r\nc\td\r\n", "removeWhitespace"), "abcd");
    assert.equal(cleanWhitespace("  a  \r\n  b  \r\n", "removeNewLines"), "  a    b  ");
    assert.equal(cleanWhitespace("  a  \r\n  b  \r\n", "trimAndRemoveNewLines"), "ab");
    assert.equal(cleanWhitespace("", "removeNewLines"), "");
  });

  it("handles empty and blank line removal modes and preserves CRLF/trailing newline", () => {
    assert.equal(cleanWhitespace("a\n\n\nb\n", "removeEmptyAll"), "a\nb\n");
    assert.equal(cleanWhitespace("a\n\n\nb\n", "removeEmptySurplus"), "a\n\nb\n");
    assert.equal(cleanWhitespace("a\n   \n\t\nb\n", "removeEmptyAll"), "a\n   \n\t\nb\n");
    assert.equal(cleanWhitespace("a\n   \n\t\nb\n", "removeBlankAll"), "a\nb\n");
    assert.equal(cleanWhitespace("a\r\n   \r\n\t\r\nb\r\n", "removeBlankSurplus"), "a\r\n   \r\nb\r\n");
    assert.equal(cleanWhitespace("a\r\n\r\nb\r\n", "removeEmptyAll"), "a\r\nb\r\n");
    assert.equal(cleanWhitespace("\n\n\n", "removeEmptyAll"), "");
    assert.equal(cleanWhitespace("   \r\n\t\r\n", "removeBlankAll"), "");
    assert.equal(cleanWhitespace("", "removeBlankAll"), "");
  });

  it("runs cleanWhitespaceCommand with lineBased: false", () => {
    assert.equal(run(cleanWhitespaceCommand, "  a \r\n  b \r\n", { mode: "trimAndRemoveNewLines" }).output, "ab");
    assert.equal(run(cleanWhitespaceCommand, "a\r\n\r\n\r\nb\r\n", { mode: "removeEmptySurplus" }).output, "a\r\n\r\nb\r\n");
  });
});

describe("sanitizeText", () => {
  it("strips HTML tags, comments, script/style blocks, and decodes entities safely", () => {
    const html =
      "<!-- comment --><style>body{color:red}</style><script>alert(1)</script><p>Hello <b>world</b> &amp; &lt;friends&gt; &#39;yo&#39;</p>";
    assert.equal(sanitizeText(html, "htmlTags"), "Hello world & <friends> 'yo'");
    assert.equal(sanitizeText('<div data-x="a>b">hi</div>', "htmlTags"), "hi");
    assert.equal(sanitizeText("a < b && c > d", "htmlTags"), "a < b && c > d");
    assert.equal(sanitizeText("", "htmlTags"), "");
  });

  it("strips ANSI escape codes and control characters while preserving tab and newlines", () => {
    const ansi = "\u001b[31mred\u001b[0m";
    const ctrl = "a\u0000b\u0007c\u007f\td\ne\rf";
    assert.equal(sanitizeText(ansi, "ansi"), "red");
    assert.equal(sanitizeText(ctrl, "control"), "abc\td\ne\rf");
    assert.equal(sanitizeText(`${ansi}\u0007!`, "ansiAndControl"), "red!");
  });

  it("removes non-ASCII characters while preserving printable ASCII, tabs, and newlines", () => {
    assert.equal(sanitizeText("Hello 🌍 café سلام\t!\nline\r\n\u0000~", "nonAscii"), "Hello  caf \t!\nline\r\n~");
  });

  it("removes diacritics and transliterates special Latin letters", () => {
    assert.equal(sanitizeText("Café naïve résumé — Łódź, Straße, Æther, cœur, Øslo", "diacritics"), "Cafe naive resume — Lodz, Strasse, AEther, coeur, Oslo");
    assert.equal(run(sanitizeTextCommand, "Crème brûlée", { mode: "diacritics" }).output, "Creme brulee");
  });
});

describe("unicodeNormalize", () => {
  it("normalizes text using NFC, NFD, NFKC, and NFKD", () => {
    const decomposed = "e\u0301";
    const composed = "\u00e9";
    assert.equal(unicodeNormalizeLines(decomposed, "nfc"), composed);
    assert.equal(unicodeNormalizeLines(composed, "nfd"), decomposed);
    assert.equal(unicodeNormalizeLines("ﬁ", "nfkc"), "fi");
    assert.equal(unicodeNormalizeLines("ﬁ\n²", "nfkd"), "fi\n2");
    assert.equal(run(unicodeNormalizeCommand, `${decomposed}\r\n`, { form: "nfc" }).output, `${composed}\r\n`);
  });
});

describe("truncateLines", () => {
  it("truncates end, start, and middle and skips lines already <= maxLength", () => {
    assert.equal(truncateLines("hello world\nhi", 8, "end", "..."), "hello...\nhi");
    assert.equal(truncateLines("hello world", 8, "start", "..."), "...world");
    assert.equal(truncateLines("hello world", 8, "middle", "..."), "hel...ld");
    assert.equal(truncateLines("hello world", 6, "middle", "..."), "he...d");
    assert.equal(truncateLines("hello world", 4, "middle", "..."), "h...");
    assert.equal(truncateLines("hello world", 5, "end", ""), "hello");
    assert.equal(truncateLines("", 5, "end", "..."), "");
  });

  it("slices ellipsis safely when ellipsis length >= maxLength", () => {
    assert.equal(truncateLines("hello world", 3, "end", "..."), "...");
    assert.equal(truncateLines("hello world", 2, "end", "..."), "..");
    assert.equal(truncateLines("hello world", 2, "start", "12345"), "12");
    assert.equal(truncateLines("hello world", 2, "middle", "😀🎉🎊"), "😀🎉");
  });

  it("is grapheme-safe for emoji ZWJ sequences and combining marks", () => {
    const input = "👨‍👩‍👧‍👦🎉🎊✨🔥";
    const out = truncateLines(input, 4, "end", "…");
    assert.equal(out, "👨‍👩‍👧‍👦🎉🎊…");
    assert.equal(countGraphemes(out), 4);

    const combining = "e\u0301e\u0301e\u0301e\u0301e\u0301";
    const outCombining = truncateLines(combining, 4, "end", "…");
    assert.equal(outCombining, "e\u0301e\u0301e\u0301…");
    assert.equal(countGraphemes(outCombining), 4);
  });

  it("rejects invalid maxLength values", () => {
    assert.throws(() => truncateLines("abc", 0, "end"), /positive integer/i);
    assert.throws(() => truncateLines("abc", -5, "end"), /positive integer/i);
    assert.throws(() => truncateLines("abc", 2.5, "end"), /positive integer/i);
    assert.throws(() => run(truncateLinesCommand, "abc", { maxLength: "xyz" }), /valid integer/i);
    assert.throws(() => run(truncateLinesCommand, "abc", { maxLength: "0" }), /positive integer/i);
  });
});

describe("redactObfuscate", () => {
  it("redacts emails, IPv4/IPv6, URLs, and all together without double-redacting", () => {
    const sample =
      "Visit (https://user:pass@192.168.1.1:8080/a), email alice@example.com, IPv4 10.0.0.1, IPv6 2001:db8::1 and ::1.";
    assert.equal(redactObfuscate("a@b.co and c.d+e@sub.example.org.", "redactEmail"), "[REDACTED] and [REDACTED].");
    assert.equal(
      redactObfuscate("v4=192.168.0.1 bad=999.1.1.1 v6=fe80::1 map=::ffff:192.0.2.1", "redactIp"),
      "v4=[REDACTED] bad=999.1.1.1 v6=[REDACTED] map=[REDACTED]",
    );
    assert.equal(
      redactObfuscate("See (https://example.com/a(b)).", "redactUrl"),
      "See ([REDACTED]).",
    );
    assert.equal(
      redactObfuscate(sample, "redactAll"),
      "Visit ([REDACTED]), email [REDACTED], IPv4 [REDACTED], IPv6 [REDACTED] and [REDACTED].",
    );
    assert.equal(
      redactObfuscate("alice@example.com 1.2.3.4", "redactAll", "hidden@mask.io"),
      "hidden@mask.io hidden@mask.io",
    );
    assert.equal(run(redactObfuscateCommand, "hi a@b.co", { mode: "redactEmail", replacement: "***" }).output, "hi ***");
    assert.equal(redactObfuscate("", "redactAll"), "");
  });

  it("obfuscates words with matching-length alphanumeric strings and chars preserving whitespace", () => {
    const input = "Hello, world! 123\n\tfoo";
    const wordsOut = redactObfuscate(input, "obfuscateWords");
    assert.match(wordsOut, /^[A-Za-z0-9]{5}, [A-Za-z0-9]{5}! [A-Za-z0-9]{3}\n\t[A-Za-z0-9]{3}$/);

    const charsOut = redactObfuscate("a-b c!\n\tde", "obfuscateChars");
    assert.match(charsOut, /^[A-Za-z0-9]{3} [A-Za-z0-9]{2}\n\t[A-Za-z0-9]{2}$/);
    assert.equal(redactObfuscate("", "obfuscateWords"), "");
  });
});

describe("extractInformation", () => {
  it("preserves regex capture, named groups, escapes, and error handling", () => {
    assert.equal(
      extractInformation("Visit https://example.com today", "https?://\\S+", "$&", DEFAULT_SETTINGS).output,
      "https://example.com",
    );
    assert.equal(
      extractInformation("id=42 name=alice", "id=(?<id>\\d+) name=(?<name>\\w+)", "$<name>:$<id> ($$1)", DEFAULT_SETTINGS)
        .output,
      "alice:42 ($1)",
    );
    assert.equal(
      extractInformation("ab", "(a)(b)", "$12:$1\\n$2\\\\n", DEFAULT_SETTINGS).output,
      "a2:a\nb\\n",
    );
    assert.equal(
      run(extractInformationCommand, "ID=9\nid=10", { filter: "id=(\\d+)", replacement: "$1" }, { ...DEFAULT_SETTINGS, caseSensitiveFiltering: false }).output,
      "9\n10",
    );
    assert.throws(() => extractInformation("a", "", "$1", DEFAULT_SETTINGS), /cannot be empty/i);
    assert.throws(() => extractInformation("a", "(a)", "", DEFAULT_SETTINGS), /cannot be empty/i);
    assert.throws(() => extractInformation("a", "[", "$1", DEFAULT_SETTINGS), /invalid regular expression/i);
  });
});

describe("extractPatterns", () => {
  it("extracts emails and supports unique deduplication", () => {
    const input = "a@example.com, b+1@sub.example.co.uk; a@example.com. Not an email: @alice";
    const all = extractPatterns(input, "emails", false);
    assert.equal(all.output, "a@example.com\nb+1@sub.example.co.uk\na@example.com");
    assert.match(all.message, /3/);

    const uniq = extractPatterns(input, "emails", true);
    assert.equal(uniq.output, "a@example.com\nb+1@sub.example.co.uk");
    assert.match(uniq.message, /2/);
  });

  it("extracts URLs cleanly with balanced parentheses and without trailing punctuation", () => {
    const input = "See https://en.wikipedia.org/wiki/Foo_(bar), (http://example.com/a), and ftp://files.test/x.zip!";
    assert.equal(
      extractPatterns(input, "urls", false).output,
      "https://en.wikipedia.org/wiki/Foo_(bar)\nhttp://example.com/a\nftp://files.test/x.zip",
    );
  });

  it("extracts IPv4 and IPv6 while rejecting invalid octets and non-IP colons", () => {
    const input = [
      "valid4: 192.168.1.1, 10.0.0.255.",
      "invalid4: 256.1.1.1, 1.2.3.4.5, 999.0.0.1",
      "valid6: 2001:0db8:85a3:0000:0000:8a2e:0370:7334, 2001:db8::1, fe80::, ::1, ::ffff:192.0.2.128",
      "not6: std::vector, foo::bar, 12:34:56, 1:2:3:4:5:6:7:8:9",
    ].join("\n");
    assert.equal(
      extractPatterns(input, "ips", false).output,
      [
        "192.168.1.1",
        "10.0.0.255",
        "2001:0db8:85a3:0000:0000:8a2e:0370:7334",
        "2001:db8::1",
        "fe80::",
        "::1",
        "::ffff:192.0.2.128",
      ].join("\n"),
    );
  });

  it("extracts integers, floats, negative, and scientific numbers", () => {
    const input = "vals: 42, -3.14, +7, .5, 1e10, -2.5E-3, end=9. ignore foo123 and 1.2.3";
    assert.equal(extractPatterns(input, "numbers", false).output, "42\n-3.14\n+7\n.5\n1e10\n-2.5E-3\n9");
  });

  it("extracts ISO, slash/dash, and Month DD, YYYY dates", () => {
    const input =
      "ISO 2024-01-15 and 2024-02-20T10:30:00Z, slash 03/25/2025, dash 12-31-24, name January 5, 2024 and Dec 31st 2025. Bad: 2024-13-45 01/15-2024";
    assert.equal(
      extractPatterns(input, "dates", false).output,
      "2024-01-15\n2024-02-20\n03/25/2025\n12-31-24\nJanuary 5, 2024\nDec 31st 2025",
    );
  });

  it("extracts Unix and Windows filepaths without matching URL path segments", () => {
    const input =
      "Unix /etc/hosts, /var/log/app.log., ~/docs/notes.md; Win C:\\Users\\alice\\report.pdf and D:\\a\\b.txt.; URL https://example.com/path/to/file.html";
    assert.equal(
      extractPatterns(input, "filepaths", false).output,
      "/etc/hosts\n/var/log/app.log\n~/docs/notes.md\nC:\\Users\\alice\\report.pdf\nD:\\a\\b.txt",
    );
  });

  it("extracts @mentions without matching inside emails", () => {
    const input = "Email alice@example.com or a.b+c@domain.org; ping @alice, (@bob_99), @carol.dev.";
    assert.equal(extractPatterns(input, "mentions", false).output, "@alice\n@bob_99\n@carol.dev");
  });

  it("extracts ASCII and Unicode #hashtags without matching headings, entities, or URL fragments", () => {
    const input = "##heading &#39;x&#39; https://example.com/p#frag #hello #café #سلام #TypeScript_5";
    assert.equal(extractPatterns(input, "hashtags", false).output, "#hello\n#café\n#سلام\n#TypeScript_5");
  });

  it("returns empty result with 0 count for empty input and works via command", () => {
    const empty = run(extractPatternsCommand, "", { pattern: "emails", unique: "yes" });
    assert.equal(empty.output, "");
    assert.match(empty.message, /0/);
  });
});

describe("filterLines", () => {
  const input = "alpha\nBETA\ngamma\nalpha 2";

  it("filters include/exclude with string and regex respecting caseSensitiveFiltering", () => {
    assert.equal(
      filterLines(input, "alpha", { filterType: "include", sourceType: "string", target: "replace", settings: DEFAULT_SETTINGS }).output,
      "alpha\nalpha 2",
    );
    assert.equal(
      filterLines(input, "beta", {
        filterType: "include",
        sourceType: "string",
        target: "replace",
        settings: { ...DEFAULT_SETTINGS, caseSensitiveFiltering: false },
      }).output,
      "BETA",
    );
    assert.equal(
      filterLines(input, "^alpha$", { filterType: "exclude", sourceType: "regex", target: "replace", settings: DEFAULT_SETTINGS }).output,
      "BETA\ngamma\nalpha 2",
    );
  });

  it("supports copy and cut targets with clipboardText", () => {
    const copied = filterLines(input, "alpha", {
      filterType: "include",
      sourceType: "string",
      target: "copy",
      settings: DEFAULT_SETTINGS,
    });
    assert.equal(copied.copyOnly, true);
    assert.equal(copied.output, "alpha\nalpha 2");
    assert.equal(copied.clipboardText, "alpha\nalpha 2");

    const cut = run(filterLinesIncludeCommand, "alpha\r\nBETA\r\nalpha 2\r\n", {
      filter: "alpha",
      sourceType: "string",
      target: "cut",
    });
    assert.equal(cut.output, "BETA\r\n");
    assert.equal(cut.clipboardText, "alpha\r\nalpha 2");
    assert.equal(cut.copyOnly, undefined);
  });

  it("supports exclude command, empty input, and error validation", () => {
    assert.equal(run(filterLinesExcludeCommand, "a\nb\nc", { filter: "b" }).output, "a\nc");
    assert.equal(
      filterLines("", "a", { filterType: "include", sourceType: "string", target: "replace", settings: DEFAULT_SETTINGS }).output,
      "",
    );
    assert.throws(
      () => filterLines("a", "", { filterType: "include", sourceType: "string", target: "replace", settings: DEFAULT_SETTINGS }),
      /cannot be empty/i,
    );
    assert.throws(
      () => filterLines("a", "[", { filterType: "include", sourceType: "regex", target: "replace", settings: DEFAULT_SETTINGS }),
      /invalid regular expression/i,
    );
  });
});
