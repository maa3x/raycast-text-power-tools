# Text Power Tools for Raycast

A Raycast extension for advanced text manipulation, inspired by and ported from [qcz/vscode-text-power-tools](https://github.com/qcz/vscode-text-power-tools).

All operations are organized into **78 orthogonal commands** across **13 category browsers** plus the **Pipelines & Chains** workbench and **Recent Outputs** history (**94** total entry points: 1 `index` browser + 1 `pipelines` workbench + 1 `recent-outputs` history view + 13 category browsers + 78 flat top-level commands, 73 of which are `view` mode and 5 zero-argument commands that run in instant `no-view` mode).

## Grouped Entry Points

- **Text Power Tools** (`index`) — Browse, search, preview, chain, and run all 78 commands (with **Pinned Favorites** and **Recently Used** sections ranked by frecency at the top).
- **Pipelines & Chains** (`pipelines`) — Build, save, preview, edit, duplicate, and run multi-step text transformation pipelines (includes 5 built-in starter presets and live step-by-step traces).
- **Recent Outputs** (`recent-outputs`) — Browse, copy, paste, diff, restore original input, and re-chain up to 25 recent transform, generator, and pipeline outputs (sensitive commands like JWT and Random String are never recorded).
- **Count & Deduplicate** (`count-dedupe`) — Lines, non-empty lines, words, unique words, characters, graphemes, UTF-8 bytes, line/adjacent occurrences, word & character frequency, deduplicate/keep duplicates or uniques, keep random lines, and **Inspect Text & Invisible Chars** (audit ZWSP/BOM/NBSP/bidi/smart quotes/homoglyphs, code point & UTF-8 byte table, inline escape reveal).
- **Sort Lines** (`sort-lines`) — Sort case-sensitively, case-insensitively, naturally, by column, length, word/grapheme count, last word, semver, IP/CIDR, decimal, hex, sort words within lines, recursively sort JSON keys, shuffle, or reverse.
- **Change Case & Text** (`change-case`) — 13 case conversions (incl. `lower case`, `UPPER CASE`, `camelCase`, `PascalCase`, `snake_case`, `kebab-case`, `CONSTANT_CASE`, `dot.case`, `Title Case`, `Sentence case`, `SpOnGe cAsE`, `sWAP cASE`, `Pascal_Case_With_Underscore`), selective in-place `convertCaseToCase`, slugify, separate words, reverse text (grapheme-safe), and repeat text.
- **Prettify & Minify** (`prettify-minify`) — Prettify or minify JSON, SQL, JavaScript, HTML, CSS, and XML.
- **Trim, Tidy & Sanitize** (`trim-sanitize`) — Trim lines, clean whitespace & newlines, sanitize text (HTML tags, control chars, ANSI codes, non-ASCII, accents/diacritics), Unicode normalize (NFC/NFD/NFKC/NFKD), grapheme-safe truncate with ellipsis, redact/obfuscate sensitive tokens, and **Find & Replace** (literal, case-insensitive, regex with captures/multiline, escape sequences `\n`/`\r`/`\t`/`\\`).
- **Extract** (`extract`) — Regex extraction with replacement templates, **Interactive Regex Tester** (live search-bar pattern, flags dropdown, capture groups, and replacement preview), and built-in extractors for emails, URLs, IPs (IPv4/IPv6), numbers, dates, filepaths, mentions, and Unicode hashtags.
- **Filter Lines** (`filter-lines`) — Include/exclude lines by string or regex (replace/copy/cut) and clear filter/extract history.
- **Convert** (`convert`) — Number bases (dec/hex/oct/bin/Roman with BigInt two's complement), increment/decrement numbers, round floats, scientific/decimal exact notation, date/timestamp, relative ↔ absolute time, humanize (bytes, durations, numbers, ordinals, words, lists, and **cron expressions**), colors (hex3/4/6/8, rgb/rgba, hsl/hsla), tabs/spaces & indentation, line endings (LF/CRLF/CR), character encodings (14 Buffer/TextDecoder modes), **JSON Power Tools** (flatten/unflatten, JSON ↔ CSV, JSON → TypeScript), and **Markdown Tools** (Markdown ↔ HTML, strip Markdown, extract links, extract code blocks).
- **Format** (`format`) — Commaize/uncommaize numbers, format as table (incl. RFC-4180 CSV & GFM Markdown tables), toggle quotes/brackets, pad & equalize lines (grapheme-safe), affix/wrap lines, align to separator, and **Lines to Code List / SQL IN** (SQL single/double/numbers, JSON/JS/Python arrays, comma-separated, Markdown bullets/checklist/numbered).
- **Join & Split Lines** (`join-split`) — Split by separator, every Nth line, or max length (word-wrap/hard-wrap); join with separator, every Nth line, or for min length.
- **Encode, Decode & Hash** (`encode-decode`) — Base64/base64url, URL/form-urlencoded, **URL & Query Dissector** (URL/query ↔ JSON, strip UTM/tracking params), HTML/XML entities, JWT decode/encode (HS256 & unsigned), JSON ↔ YAML, JSON escape/unescape/lines-to-strings, escape/unescape quotes, Unicode escapes, and cryptographic hashes (MD5, SHA-1/224/256/384/512).
- **Generate & Insert** (`generate`) — Line numbers, number & predefined sequences, dates/times, IDs (UUID v4/v7, ULID, CUID2, NanoID), random numbers/strings/list picks, plus localized Faker data (person, location/coordinates, internet, date/time/calendar, things/Lorem Ipsum across 8 locales).
- **Text Slots & Paste** (`text-slots`) — Live **Text Slots Manager** (1–5 with preview, paste, copy, save selection/clipboard, edit, clear) and spread-paste from clipboard.

## Features

- Automatically uses **Selected Text** (falling back to **Clipboard**), or switch to **Custom Input** (`⌘E`).
- **Direct Command Action** preference: choose whether flat parametric commands open the result preview (`preview`) or paste immediately (`paste`, preserving cut lines on clipboard and keeping copy-only filter results from overwriting the selection).
- **Live-preview Option List (`OptionListView`)** — Multi-mode commands open an interactive live-preview list with smart sample inputs, secondary dropdown filters, paste/copy/full-result actions, parameter form (`⌘G`), and preview toggle (`⌘⇧P`); passing inline arguments still runs the direct fast-path.
- **Unified Diff** (`⌘D`) — Toggle a unified diff view with `+added / -removed` line counts inside Result View.
- **Saved Pipelines & chain capture** (`pipelines` / `⌘S`) — Build, edit, duplicate, delete, and live-preview reusable multi-step pipelines from the workbench, or press `⌘S` in Result View after chaining 2+ commands to save the chain as a pipeline.
- **Pin Favorites** (`⌘⇧F`) — Pin your most-used commands to the **Pinned Favorites** section at the top of the All Commands browser.
- **Zero-argument instant commands**: `no-view` flat commands (`Reverse Lines`, `Shuffle Lines`, `Slugify`, `Reverse Text`, `Clear Filter & Extract History`) run immediately without flashing a Raycast window.
- **Syntax highlighting & stats** in Result View with auto-detection, manual `⌘L` override, and commaized input/output line & character counts.
- **Sticky last-used parameters** — `ParameterForm`, `OptionListView`, and `ConvertCaseView` remember your last-used options (excluding sensitive/ephemeral fields like `jwt.secret` and `setTextSlot.content`), with one-press **Reset to Defaults** (`⌘⇧R` in forms/case converter, `⌘⌥R` in option lists).
- **Rich live previews & Quick Run** (`⌘⇧P` / `⌘↩` / `⌘C`) — Command browsers preview parametric transforms and generators using your last-used (or default) parameters with smart sample inputs when empty, input source/stats headers, and secondary **Quick Paste / Quick Copy** shortcuts.
- **Chain transformations with Undo & Diff** — Press `⌘⇧U` on any result (or pipeline output) to load it back as input; the browser tracks your chain trail in the title bar with **Undo Last Chain Step** (`⌘⇧Z`), **Diff vs Original Input** (`⌘D`), **Save Chain as Pipeline** (`⌘S`), and **Reset Chain**.
- **Recent Outputs History** (`recent-outputs` / `⌘⇧H`) — Locally records up to 25 recent outputs (and original inputs, capped at 50 KB per field) for recovery and diffing; skips `JWT`, `Random String`, and raw input on `Redact/Obfuscate`, and can be toggled in preferences.
- **Change Parameters** (`⌘E`) on Result View to tweak parameters without restarting.
- **History, Favorites, Pipelines, Sticky Params & Text Slots** persisted with Raycast `LocalStorage`.
