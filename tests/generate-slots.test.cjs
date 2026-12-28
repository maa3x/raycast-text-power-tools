const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { runDefinition } = require("../src/lib/execute.ts");
const { DEFAULT_SETTINGS } = require("../src/lib/types.ts");
const {
  GENERATE_COMMANDS,
  generateIdsCommand,
  generateRandomFromListCommand,
  generateRandomNumberCommand,
  generateRandomStringCommand,
  insertDateTimeCommand,
  insertLineNumbersCommand,
  insertNumberSequenceCommand,
  insertSequenceCommand,
} = require("../src/lib/registry/generate.ts");
const {
  GENERATE_FAKE_COMMANDS,
  generateFakeDateTimeCommand,
  generateFakeInternetCommand,
  generateFakeLocationCommand,
  generateFakePersonCommand,
  generateFakeThingsTextCommand,
} = require("../src/lib/registry/generateFake.ts");
const {
  SLOT_COMMANDS,
  pasteTextSlotCommand,
  setTextSlotCommand,
  spreadPasteCommand,
} = require("../src/lib/registry/slots.ts");

function exec(command, { input = "", clipboard = "", params = {}, settings = DEFAULT_SETTINGS } = {}) {
  return runDefinition(command, { input, clipboard, params, settings });
}

describe("registry metadata & faker isolation", () => {
  it("exports all required commands with explicit cliName and category", () => {
    assert.equal(GENERATE_COMMANDS.length, 8);
    assert.equal(GENERATE_FAKE_COMMANDS.length, 5);
    assert.equal(SLOT_COMMANDS.length, 3);

    for (const cmd of [...GENERATE_COMMANDS, ...GENERATE_FAKE_COMMANDS]) {
      assert.equal(cmd.category, "Generate");
      assert.match(cmd.cliName, /^cmd-[a-z0-9-]+$/);
    }
    for (const cmd of SLOT_COMMANDS) {
      assert.equal(cmd.category, "TextSlots");
      assert.match(cmd.cliName, /^cmd-[a-z0-9-]+$/);
    }

    assert.equal(pasteTextSlotCommand.kind, "pasteSlot");
    assert.equal(setTextSlotCommand.kind, "setSlot");
    assert.equal(spreadPasteCommand.lineBased, true);
    assert.equal(insertLineNumbersCommand.lineBased, true);
  });

  it("keeps src/lib/registry/generate.ts and generateCore.ts free of @faker-js/faker", () => {
    const genReg = fs.readFileSync(path.join(__dirname, "../src/lib/registry/generate.ts"), "utf8");
    const genCore = fs.readFileSync(path.join(__dirname, "../src/lib/transforms/generateCore.ts"), "utf8");
    assert.doesNotMatch(genReg, /@faker-js\/faker|generateFaker/);
    assert.doesNotMatch(genCore, /@faker-js\/faker|generateFaker/);
  });

  it("uses only explicit locale subpath imports in faker modules", () => {
    const fakerDir = path.join(__dirname, "../src/lib/transforms/faker");
    const files = fs
      .readdirSync(fakerDir)
      .filter((f) => f.endsWith(".ts"))
      .sort();
    const allMatches = new Set();

    for (const file of files) {
      const src = fs.readFileSync(path.join(fakerDir, file), "utf8");
      assert.doesNotMatch(src, /allFakers/);
      assert.doesNotMatch(src, /from\s+["']@faker-js\/faker["']/);
      const matches = src.match(/@faker-js\/faker\/locale\/[a-z]+/g) || [];
      for (const m of matches) {
        allMatches.add(m);
      }
      if (file !== "person.ts") {
        assert.deepEqual(matches, ["@faker-js/faker/locale/en"], `${file} should only import English Faker locale`);
      }
    }

    assert.deepEqual([...allMatches].sort(), [
      "@faker-js/faker/locale/de",
      "@faker-js/faker/locale/en",
      "@faker-js/faker/locale/es",
      "@faker-js/faker/locale/fr",
      "@faker-js/faker/locale/it",
      "@faker-js/faker/locale/ja",
      "@faker-js/faker/locale/nl",
      "@faker-js/faker/locale/ru",
    ]);
  });
});

describe("generateIdsCommand", () => {
  it("generates valid UUID v4", () => {
    const lines = exec(generateIdsCommand, { params: { type: "uuidV4", count: "10" } }).output.split("\n");
    assert.equal(lines.length, 10);
    assert.equal(new Set(lines).size, 10);
    for (const id of lines) {
      assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });

  it("generates valid UUID v4 without dashes", () => {
    const lines = exec(generateIdsCommand, { params: { type: "uuidV4NoDash", count: "5" } }).output.split("\n");
    assert.equal(lines.length, 5);
    for (const id of lines) {
      assert.match(id, /^[0-9a-f]{12}4[0-9a-f]{3}[89ab][0-9a-f]{15}$/);
    }
  });

  it("generates valid RFC 9562 UUID v7 embedding current timestamp", () => {
    const before = Date.now();
    const lines = exec(generateIdsCommand, { params: { type: "uuidV7", count: "5" } }).output.split("\n");
    const after = Date.now();
    assert.equal(lines.length, 5);
    assert.equal(new Set(lines).size, 5);
    for (const id of lines) {
      assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      const hex = id.replace(/-/g, "");
      const ts = Number(BigInt(`0x${hex.slice(0, 12)}`));
      assert.ok(ts >= before && ts <= after, `UUIDv7 timestamp ${ts} outside [${before}, ${after}]`);
    }
  });

  it("generates valid Crockford Base32 ULID embedding current timestamp", () => {
    const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
    const before = Date.now();
    const lines = exec(generateIdsCommand, { params: { type: "ulid", count: "5" } }).output.split("\n");
    const after = Date.now();
    assert.equal(lines.length, 5);
    assert.equal(new Set(lines).size, 5);
    for (const id of lines) {
      assert.match(id, /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/);
      let ts = 0n;
      for (const ch of id.slice(0, 10)) {
        ts = ts * 32n + BigInt(CROCKFORD.indexOf(ch));
      }
      assert.ok(Number(ts) >= before && Number(ts) <= after);
    }
  });

  it("generates valid 24-char lowercase CUID2 starting with a letter", () => {
    const lines = exec(generateIdsCommand, { params: { type: "cuid2", count: "10" } }).output.split("\n");
    assert.equal(lines.length, 10);
    assert.equal(new Set(lines).size, 10);
    for (const id of lines) {
      assert.match(id, /^[a-z][a-z0-9]{23}$/);
    }
  });

  it("generates valid 21-char URL-safe NanoID", () => {
    const lines = exec(generateIdsCommand, { params: { type: "nanoid", count: "10" } }).output.split("\n");
    assert.equal(lines.length, 10);
    assert.equal(new Set(lines).size, 10);
    for (const id of lines) {
      assert.match(id, /^[A-Za-z0-9_-]{21}$/);
    }
  });
});

describe("insertLineNumbersCommand", () => {
  it("supports plain and zero-padded styles with custom start and step", () => {
    assert.equal(
      exec(insertLineNumbersCommand, { input: "a\nb\nc", params: { style: "plain", start: "1", step: "1" } }).output,
      "1 a\n2 b\n3 c",
    );
    assert.equal(
      exec(insertLineNumbersCommand, { input: "a\nb\nc\n", params: { style: "padded", start: "5", step: "5" } }).output,
      "05 a\n10 b\n15 c\n",
    );
    assert.equal(
      exec(insertLineNumbersCommand, { input: "a\r\nb\r\n", params: { style: "plain", start: "10", step: "-2" } })
        .output,
      "10 a\r\n8 b\r\n",
    );
  });
});

describe("insertNumberSequenceCommand", () => {
  it("generates decimal, hex, and roman sequences with start, count, and step", () => {
    assert.equal(
      exec(insertNumberSequenceCommand, { params: { base: "decimal", start: "10", count: "4", step: "5" } }).output,
      "10\n15\n20\n25",
    );
    assert.equal(
      exec(insertNumberSequenceCommand, {
        params: { base: "hex", start: "a", count: "4", step: "2" },
        settings: { ...DEFAULT_SETTINGS, insertUppercaseHexNumbers: false },
      }).output,
      "a\nc\ne\n10",
    );
    assert.equal(
      exec(insertNumberSequenceCommand, {
        params: { base: "hex", start: "a", count: "4", step: "2" },
        settings: { ...DEFAULT_SETTINGS, insertUppercaseHexNumbers: true },
      }).output,
      "A\nC\nE\n10",
    );
    assert.equal(
      exec(insertNumberSequenceCommand, { params: { base: "roman", start: "1", count: "5", step: "1" } }).output,
      "I\nII\nIII\nIV\nV",
    );
    assert.throws(
      () => exec(insertNumberSequenceCommand, { params: { base: "decimal", start: "1", count: "5", step: "0" } }),
      /non-zero/i,
    );
  });
});

describe("insertSequenceCommand and insertDateTimeCommand", () => {
  it("generates predefined sequences", () => {
    assert.equal(
      exec(insertSequenceCommand, { params: { sequence: "lowercaseLetters", count: "3" } }).output,
      "a\nb\nc",
    );
    assert.equal(
      exec(insertSequenceCommand, { params: { sequence: "natoPhonetic", count: "2" } }).output,
      "Alfa\nBravo",
    );
    assert.equal(exec(insertSequenceCommand, { params: { sequence: "lowercaseGreek", count: "3" } }).output, "α\nβ\nγ");
    assert.equal(
      exec(insertSequenceCommand, { params: { sequence: "monthsShortEn", count: "3" } }).output,
      "Jan\nFeb\nMar",
    );
    assert.equal(
      exec(insertSequenceCommand, { params: { sequence: "daysLongEn", count: "2" } }).output,
      "Monday\nTuesday",
    );
  });

  it("generates date/time formats", () => {
    assert.match(
      exec(insertDateTimeCommand, { params: { kind: "utcTimestamp" } }).output,
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/,
    );
    assert.match(exec(insertDateTimeCommand, { params: { kind: "unixTimestamp" } }).output, /^\d+$/);
    assert.ok(exec(insertDateTimeCommand, { params: { kind: "date" } }).output.length > 0);
  });
});

describe("generateRandomNumberCommand", () => {
  it("generates int, float, and hex within bounds respecting uppercase hex setting", () => {
    const ints = exec(generateRandomNumberCommand, {
      params: { type: "int", min: "10", max: "20", count: "15" },
    }).output.split("\n");
    assert.equal(ints.length, 15);
    for (const s of ints) {
      assert.match(s, /^\d+$/);
      const v = Number(s);
      assert.ok(v >= 10 && v <= 20);
    }

    const floats = exec(generateRandomNumberCommand, {
      params: { type: "float", min: "1.5", max: "2.5", count: "10" },
    }).output.split("\n");
    assert.equal(floats.length, 10);
    for (const s of floats) {
      const v = Number(s);
      assert.ok(Number.isFinite(v) && v >= 1.5 && v <= 2.5);
    }

    const hexUpper = exec(generateRandomNumberCommand, {
      params: { type: "hex", min: "a", max: "ff", count: "10" },
      settings: { ...DEFAULT_SETTINGS, insertUppercaseHexNumbers: true },
    }).output.split("\n");
    assert.equal(hexUpper.length, 10);
    for (const s of hexUpper) {
      assert.match(s, /^[0-9A-F]+$/);
      const v = parseInt(s, 16);
      assert.ok(v >= 0xa && v <= 0xff);
    }

    const hexLower = exec(generateRandomNumberCommand, {
      params: { type: "hex", min: "10", max: "1f", count: "5" },
      settings: { ...DEFAULT_SETTINGS, insertUppercaseHexNumbers: false },
    }).output.split("\n");
    for (const s of hexLower) {
      assert.match(s, /^[0-9a-f]+$/);
    }
  });
});

describe("generateRandomStringCommand and generateRandomFromListCommand", () => {
  it("generates fixed-length strings when maxLength is blank", () => {
    const lines = exec(generateRandomStringCommand, {
      params: { charset: "alphanumeric", minLength: "16", maxLength: "", count: "5" },
    }).output.split("\n");
    assert.equal(lines.length, 5);
    for (const s of lines) {
      assert.match(s, /^[A-Za-z0-9]{16}$/);
    }
  });

  it("generates variable-length strings in [minLength, maxLength] and respects uppercase hex", () => {
    const lines = exec(generateRandomStringCommand, {
      params: { charset: "hex", minLength: "8", maxLength: "12", count: "20" },
      settings: { ...DEFAULT_SETTINGS, insertUppercaseHexNumbers: true },
    }).output.split("\n");
    assert.equal(lines.length, 20);
    for (const s of lines) {
      assert.match(s, /^[0-9A-F]{8,12}$/);
    }
    assert.throws(
      () => exec(generateRandomStringCommand, { params: { charset: "letters", minLength: "10", maxLength: "5" } }),
      /cannot be lower/i,
    );
  });

  it("picks random items from a comma-separated list", () => {
    const allowed = new Set(["alpha", "beta", "gamma"]);
    const lines = exec(generateRandomFromListCommand, {
      params: { items: "alpha, beta, gamma", count: "10" },
    }).output.split("\n");
    assert.equal(lines.length, 10);
    for (const item of lines) {
      assert.ok(allowed.has(item));
    }
  });
});

describe("Faker commands", () => {
  it("generateFakePersonCommand works across all fields, genders, and 8 locales", () => {
    const fields = ["fullName", "firstName", "middleName", "lastName", "title"];
    const genders = ["any", "male", "female"];
    const locales = ["en", "de", "fr", "es", "it", "nl", "ru", "ja"];

    for (const locale of locales) {
      for (const field of fields) {
        const out = exec(generateFakePersonCommand, {
          params: { field, gender: "any", count: "2", locale },
        }).output.split("\n");
        assert.equal(out.length, 2, `${locale}/${field} count`);
        assert.ok(
          out.every((line) => line.trim().length > 0),
          `${locale}/${field} non-empty`,
        );
      }
    }
    for (const gender of genders) {
      const out = exec(generateFakePersonCommand, {
        params: { field: "firstName", gender, count: "3", locale: "en" },
      }).output.split("\n");
      assert.equal(out.length, 3);
      assert.ok(out.every((line) => line.trim().length > 0));
    }
  });

  it("generateFakeLocationCommand works across all fields including polygon coordinates", () => {
    const fields = [
      "continent",
      "country",
      "countryCode",
      "state",
      "city",
      "district",
      "address",
      "zipCode",
      "phoneNumber",
    ];
    for (const field of fields) {
      const lines = exec(generateFakeLocationCommand, { params: { field, count: "3" } }).output.split("\n");
      assert.equal(lines.length, 3, field);
      assert.ok(
        lines.every((l) => l.trim().length > 0),
        field,
      );
    }

    const coordFields = [
      "coordinatesGlobal",
      "coordinatesAfrica",
      "coordinatesAsia",
      "coordinatesEurope",
      "coordinatesNorthAmerica",
      "coordinatesSouthAmerica",
    ];
    for (const field of coordFields) {
      const lines = exec(generateFakeLocationCommand, { params: { field, count: "3" } }).output.split("\n");
      assert.equal(lines.length, 3, field);
      for (const line of lines) {
        assert.match(line, /^-?\d+\.\d{6}, -?\d+\.\d{6}$/, `${field}: ${line}`);
        const [lat, lon] = line.split(", ").map(Number);
        assert.ok(lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180);
      }
    }
  });

  it("generateFakeInternetCommand works across all fields with valid formats", () => {
    for (const field of ["ipv4", "ipv6", "domain", "email", "username", "filepath", "url"]) {
      const lines = exec(generateFakeInternetCommand, { params: { field, count: "3" } }).output.split("\n");
      assert.equal(lines.length, 3, field);
      assert.ok(
        lines.every((l) => l.trim().length > 0),
        field,
      );
    }
    assert.match(
      exec(generateFakeInternetCommand, { params: { field: "ipv4", count: "1" } }).output,
      /^(?:\d{1,3}\.){3}\d{1,3}$/,
    );
    assert.match(
      exec(generateFakeInternetCommand, { params: { field: "email", count: "1" } }).output,
      /^[^@\s]+@[^@\s]+\.[^@\s]+$/,
    );
    assert.match(exec(generateFakeInternetCommand, { params: { field: "url", count: "1" } }).output, /^https?:\/\//);
  });

  it("generateFakeDateTimeCommand works across all fields including ASCII calendar", () => {
    assert.match(
      exec(generateFakeDateTimeCommand, { params: { field: "date", count: "1" } }).output,
      /^\d{4}-\d{2}-\d{2}$/,
    );
    assert.match(
      exec(generateFakeDateTimeCommand, { params: { field: "time12", count: "1" } }).output,
      /^\d{1,2}:\d{2}:\d{2}\s[AP]M$/,
    );
    assert.match(
      exec(generateFakeDateTimeCommand, { params: { field: "time24", count: "1" } }).output,
      /^\d{2}:\d{2}:\d{2}$/,
    );
    for (const field of ["timezone", "weekdayShort", "weekdayLong", "monthShort", "monthLong"]) {
      const lines = exec(generateFakeDateTimeCommand, { params: { field, count: "3" } }).output.split("\n");
      assert.equal(lines.length, 3, field);
      assert.ok(
        lines.every((l) => l.trim().length > 0),
        field,
      );
    }
    const calendars = exec(generateFakeDateTimeCommand, { params: { field: "calendar", count: "2" } }).output.split(
      "\n\n",
    );
    assert.equal(calendars.length, 2);
    for (const cal of calendars) {
      assert.match(cal, /Su Mo Tu We Th Fr Sa/);
      assert.match(cal, /\b1\b/);
      assert.match(cal, /\b28\b/);
    }
  });

  it("generateFakeThingsTextCommand works across all fields and respects lorem settings", () => {
    for (const field of ["color", "food", "animal", "word", "sentence"]) {
      const lines = exec(generateFakeThingsTextCommand, { params: { field, count: "3" } }).output.split("\n");
      assert.equal(lines.length, 3, field);
      assert.ok(
        lines.every((l) => l.trim().length > 0),
        field,
      );
    }
    const paragraphs = exec(generateFakeThingsTextCommand, { params: { field: "paragraph", count: "2" } }).output.split(
      "\n\n",
    );
    assert.equal(paragraphs.length, 2);

    const customSettings = {
      ...DEFAULT_SETTINGS,
      loremIpsumMinWordsPerSentence: 5,
      loremIpsumMaxWordsPerSentence: 5,
      loremIpsumMinSentencesPerParagraph: 2,
      loremIpsumMaxSentencesPerParagraph: 2,
    };
    const loremSentences = exec(generateFakeThingsTextCommand, {
      params: { field: "loremSentence", count: "3" },
      settings: customSettings,
    }).output.split("\n");
    assert.equal(loremSentences.length, 3);
    for (const s of loremSentences) {
      assert.equal(s.trim().split(/\s+/).length, 5);
    }

    const loremParagraphs = exec(generateFakeThingsTextCommand, {
      params: { field: "loremParagraph", count: "2" },
      settings: customSettings,
    }).output.split("\n\n");
    assert.equal(loremParagraphs.length, 2);
    for (const p of loremParagraphs) {
      const sentenceCount = p.split(".").filter((x) => x.trim().length > 0).length;
      assert.equal(sentenceCount, 2);
    }
  });
});

describe("spreadPasteCommand (slots.ts)", () => {
  it("strips single trailing newline from clipboard and preserves target trailing newline and CRLF", () => {
    assert.equal(
      exec(spreadPasteCommand, {
        input: "1\n2\n3\n4\n",
        clipboard: "A\nB\n",
        params: { mode: "repeat", emptyLines: "include" },
      }).output,
      "A\nB\nA\nB\n",
    );
    assert.equal(
      exec(spreadPasteCommand, {
        input: "1\r\n2\r\n3\r\n",
        clipboard: "A\r\nB\r\n",
        params: { mode: "once", emptyLines: "include" },
      }).output,
      "A\r\nB\r\n3\r\n",
    );
    assert.equal(
      exec(spreadPasteCommand, {
        input: "1\n2\n3\n",
        clipboard: "A\n\nB\n\n",
        params: { mode: "once", emptyLines: "skip" },
      }).output,
      "A\nB\n3\n",
    );
    assert.equal(
      exec(spreadPasteCommand, {
        input: "keep\nme\n",
        clipboard: "\n\n",
        params: { mode: "repeat", emptyLines: "skip" },
      }).output,
      "keep\nme\n",
    );
  });
});
