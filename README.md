# Text Power Tools for Raycast

A Raycast extension for advanced text manipulation, inspired by and ported from [qcz/vscode-text-power-tools](https://github.com/qcz/vscode-text-power-tools).

All operations are organized into **84 orthogonal commands** across **13 category browsers** plus the **Pipelines & Chains** workbench and **Recent Outputs** history (**100** total entry points: 1 `index` browser + 1 `pipelines` workbench + 1 `recent-outputs` history view + 13 category browsers + 84 flat top-level commands — 96 `view` entries in total and 4 zero-argument instant commands that run in `no-view` mode).

## Grouped Entry Points

- **Text Power Tools** (`index`) — Browse, search, preview, chain, and run all 84 commands (with **Pinned Favorites**, **Suggested for Input**, and **Recently Used** sections ranked by frecency at the top). `CommandBrowser` accepts commands grouped by section (`title`, optional `subtitle`, `inset`, `key`, and `commands`), a title-keyed record of command arrays, or a backwards-compatible flat array automatically grouped by category.
- **Pipelines & Chains** (`pipelines`) — Build, save, preview, edit, duplicate, enable/disable steps, run up to any step, and execute multi-step text transformation pipelines (includes 5 built-in starter presets and live step-by-step traces).
- **Recent Outputs** (`recent-outputs`) — Browse, copy, paste, diff, restore original input, re-chain up to 25 recent transform, generator, and pipeline outputs (sensitive commands like JWT, Random String, and Redact/Obfuscate — and any pipeline containing them, even disabled steps — are never recorded), and run **Repeat Last Operation** from this separate view without inheriting the browser's current chain, stored input text, or `persist:false` values (prompts for signing keys, a second compare input, or input text when needed).
- **Count & Deduplicate** (`count-dedupe`) — Lines, non-empty lines, words, unique words, characters, graphemes, UTF-8 bytes, line/adjacent occurrences, word & character frequency, deduplicate/keep duplicates or uniques, keep random lines, and **Inspect Text & Invisible Chars** (audit ZWSP/BOM/NBSP/bidi/smart quotes/homoglyphs, code point & UTF-8 byte table, inline escape reveal, and **Inspect Suspicious Positions** line/column jumper).
- **Sort Lines** (`sort-lines`) — Sort case-sensitively, case-insensitively, naturally, by column, length, word/grapheme count, last word, semver, IP/CIDR, decimal, hex, sort words within lines, recursively sort JSON keys, shuffle, or reverse.
- **Change Case & Text** (`change-case`) — 13 case conversions (incl. `lower case`, `UPPER CASE`, `camelCase`, `PascalCase`, `snake_case`, `kebab-case`, `CONSTANT_CASE`, `dot.case`, `Title Case`, `Sentence case`, `SpOnGe cAsE`, `sWAP cASE`, `Pascal_Case_With_Underscore`), selective in-place `convertCaseToCase`, slugify, separate words, reverse text (grapheme-safe), and repeat text.
- **Prettify & Minify** (`prettify-minify`) — Prettify or minify JSON, SQL, JavaScript, HTML, CSS, and XML with automatic language detection in the option list preview.
- **Trim, Tidy & Sanitize** (`trim-sanitize`) — Trim lines, clean whitespace & newlines, sanitize text (HTML tags, control chars, ANSI codes, non-ASCII, accents/diacritics), Unicode normalize (NFC/NFD/NFKC/NFKD), grapheme-safe truncate with ellipsis, redact/obfuscate sensitive tokens, **Find & Replace** (literal, case-insensitive, regex with captures/multiline, escape sequences `\n`/`\r`/`\t`/`\\`), and **Multi-Step Find & Replace** (sequential literal/regex rule lists).
- **Extract** (`extract`) — Regex extraction with replacement templates, **Interactive Regex Tester** (live search-bar pattern, flags dropdown, capture groups, replacement preview, and **Multi-Sample Test Cases**), built-in extractors (emails, URLs, IPs, numbers, dates, paths, mentions, Unicode hashtags), and **Parse Logs (JSONL / KV)** (structured extraction to lines, Markdown table, or JSON).
- **Filter Lines** (`filter-lines`) — Include/exclude lines by string or regex (replace/copy/cut), **Compare Texts & Lists** (unified diff, intersection, difference, symmetric difference, union), and **Clear Filter & Extract History** (scoped to `both` / `filter` / `extract` with optional `olderThanDays`).
- **Convert** (`convert`) — Number bases (dec/hex/oct/bin/Roman with BigInt two's complement), increment/decrement numbers, round floats, scientific/decimal exact notation, date/timestamp (with timezone & Persian/Jalali support), relative ↔ absolute time, humanize (bytes, durations, numbers, ordinals, words, lists, and **cron expressions**), colors (hex3/4/6/8, rgb/rgba, hsl/hsla with light/dark background contrast & alpha preview), tabs/spaces & indentation, line endings (LF/CRLF/CR), character encodings (14 Buffer/TextDecoder modes), **JSON Power Tools** (flatten/unflatten, JSON ↔ CSV, JSON → TypeScript, and **JSON Path extraction**), **Markdown Tools** (Markdown ↔ HTML, strip Markdown, extract links, extract code blocks), and **Convert Data Types** (typed schema casting for JSON arrays and CSV).
- **Format** (`format`) — Commaize/uncommaize numbers, format as table (incl. RFC-4180 CSV & GFM Markdown tables), **CSV Column Tools** (select/reorder, remove, or rename RFC-4180 CSV columns), toggle quotes/brackets, pad & equalize lines (grapheme-safe), affix/wrap lines, **Apply Variable Template**, align to separator, and **Lines to Code List / SQL IN** (SQL single/double/numbers with optional chunking, JSON/JS/Python arrays, comma-separated, Markdown bullets/checklist/numbered).
- **Join & Split Lines** (`join-split`) — Split by separator, every Nth line, or max length (word-wrap/hard-wrap); join with separator, every Nth line, or for min length.
- **Encode, Decode & Hash** (`encode-decode`) — Base64/base64url, URL/form-urlencoded, **URL & Query Dissector** (URL/query ↔ JSON, strip UTM/tracking params), HTML/XML entities, JWT decode/encode (HS256 & unsigned), JSON ↔ YAML, JSON escape/unescape/lines-to-strings, escape/unescape quotes, Unicode escapes, and cryptographic hashes (MD5, SHA-1/224/256/384/512).
- **Generate & Insert** (`generate`) — Line numbers, number & predefined sequences, dates/times, IDs (UUID v4/v7, ULID, CUID2, NanoID), random numbers/strings/list picks, plus localized Faker data (person, location/coordinates, internet, date/time/calendar, things/Lorem Ipsum across 8 locales).
- **Text Slots & Paste** (`text-slots`) — Live **Text Slots Manager** (1–5 with custom names, relative last-updated timestamps, name/content search, replace/append with separator, preview, paste, copy, save selection/clipboard, edit, clear) and spread-paste from clipboard.

## Features

- Automatically uses **Selected Text** (falling back to **Clipboard**), or switch to **Custom Input** (`⌘E`).
- **Direct Command Action** preference: choose whether flat parametric commands open the result preview (`preview`) or paste immediately (`paste`, preserving cut lines on clipboard and keeping copy-only filter results from overwriting the selection).
- **Live-preview Option List (`OptionListView`)** — Multi-mode commands open an interactive live-preview list with smart sample inputs, actual input-source labels, explicit status labels (`Full Result` / `Sample` / `Source`, plus `Preview (... chars)` for truncated input/output), secondary dropdown filters, paste (`⌘⇧↩`) / copy (`⌘C`) / preview (`⌘↩`) actions, parameter form (`⌘G`), **Named Presets** (save with overwrite confirmation, load, rename, duplicate, delete), and preview toggle (`⌘⇧P`); passing inline arguments still runs the direct fast-path.
- **Unified Diff** (`⌘D`) — Toggle a unified diff view with `+added / -removed` line counts inside Result View.
- **Saved Pipelines & chain capture** (`pipelines` / `⌘S`) — Build, edit, duplicate, delete, enable/disable individual steps (including temporary toggles on built-in presets), run up to any step, and live-preview reusable multi-step pipelines from the workbench, or press `⌘S` in Result View after chaining 2+ commands to save the chain as a pipeline. Partial runs use the workbench's active Selection / Clipboard / Custom input source and record only steps 1..N in history.
- **Named Presets & Repeat Last Operation** (`⌘⇧L`) — Save/reuse named parameter presets inside forms and option lists (duplicate names ask before overwriting); **Repeat Last Operation** is available in the main browser and Recent Outputs views and runs the last command on fresh selection/clipboard without ever storing old input text or `persist:false` secrets (prompts for signing keys if required). Raycast enforces a hard 100-command manifest cap, so it remains an action inside those two top-level views rather than a 101st manifest command.
- **Pin Favorites** (`⌘⇧F`) — Pin your most-used commands to the **Pinned Favorites** section at the top of the All Commands browser.
- **Zero-argument instant commands**: `no-view` flat commands (`Reverse Lines`, `Shuffle Lines`, `Slugify`, `Reverse Text`) run immediately without flashing a Raycast window.
- **Syntax highlighting, status & stats** in Result View with auto-detection, manual `⌘L` override, explicit `Full Result` / `Sample` / `Source` status label, and commaized input/output line & character counts.
- **Sticky last-used parameters** — `ParameterForm`, `OptionListView`, and `ConvertCaseView` remember your last-used options (excluding sensitive/ephemeral fields like `jwt.secret`, `prettifyMinify.autoDetect`, `compareTextLists.secondInput`, `convertCaseToCase.occurrences`, and `setTextSlot.content`), with one-press **Reset to Defaults** (`⌘⇧R` in forms/case converter, `⌘⌥R` in option lists). Multi-line parameters (`items`, `rules`, `secondInput`) render as `Form.TextArea`.
- **Visual color preview** — `Convert Color Format` shows alpha-aware swatches on light and dark backgrounds in both Option List previews and Result View, alongside contrast ratios.
- **Bounded previews with honest labels** — Live previews label truncated input/output as partial previews instead of `Full Result`; the Regex Tester marks truncated match lists as `Truncated Matches`; Unicode Normalize's "Changed characters only" report is shown in addition to the normalized output before applying it.
- **Inspect Suspicious Positions** — Available from both Option List and Result View, showing line/column, surrounding text context, and explicit homoglyph names (e.g. `U+0430 Homoglyph (Latin a)`).
- **Rich live previews & Quick Run** (`⌘⇧P` / `⌘↩` preview / `⌘⇧↩` paste / `⌘C` copy) — Command browsers preview parametric transforms and generators using your last-used (or default) parameters with smart sample inputs when empty, input source/stats headers, and secondary **Quick Paste / Quick Copy** shortcuts.
- **Chain transformations with Undo & Diff** — Press `⌘⇧U` on any result (or pipeline output) to load it back as input; the browser tracks your chain trail in the title bar with **Undo Last Chain Step** (`⌘⇧Z`), **Diff vs Original Input** (`⌘D`), **Save Chain as Pipeline** (`⌘S`), and **Reset Chain**.
- **Privacy & Recent Outputs History** (`recent-outputs` / `⌘⇧H`) — Locally records up to 25 recent outputs (and original inputs, capped at 50 KB per field) for recovery and diffing; skips `JWT`, `Random String`, `Redact/Obfuscate`, user-excluded private commands, and any pipeline containing them (even disabled steps). `lastOperation.v1` and presets never store input text or `persist:false` secrets.
- **Change Parameters** (`⌘E`) on Result View to tweak parameters without restarting.
- **History, Favorites, Presets, Pipelines, Sticky Params & Text Slots** persisted with Raycast `LocalStorage` (with scoped/age-based clearing for filter & extract history that leaves unrelated keys untouched). Corrupt stored JSON is preserved as-is and reported instead of being silently overwritten with empty defaults.
- **Performance baseline** — `npm run benchmark` measures 5- vs 50-step chains over short text, 10k lines, valid/invalid JSON >2,000 chars, and emoji/RTL text (30 warm iterations, median/p95, cold run, peak memory, 20 rapid switches) and updates [`docs/benchmark-report.md`](docs/benchmark-report.md).

## Keyboard Shortcuts (macOS / Windows)

| Action | macOS | Windows |
| --- | --- | --- |
| Preview / view full result | `⌘↩` | `Ctrl+Enter` |
| Quick paste result | `⌘⇧↩` | `Ctrl+Shift+Enter` |
| Copy result | `⌘C` | `Ctrl+C` |
| Configure parameters | `⌘G` | `Ctrl+G` |
| Use result as input | `⌘⇧U` | `Ctrl+Shift+U` |
| Toggle diff | `⌘D` | `Ctrl+D` |
| Toggle preview | `⌘⇧P` | `Ctrl+Shift+P` |
| Pin / unpin favorite | `⌘⇧F` | `Ctrl+Shift+F` |
| View recent outputs | `⌘⇧H` | `Ctrl+Shift+H` |
| Repeat last operation | `⌘⇧L` | `Ctrl+Shift+L` |
| Reset to defaults | `⌘⇧R` (forms/case) / `⌘⌥R` (option list) | `Ctrl+Shift+R` / `Ctrl+Alt+R` |
| Regenerate preview / replace (Regex Tester) | `⌘⇧R` | `Ctrl+Shift+R` |
| Undo last chain step | `⌘⇧Z` | `Ctrl+Shift+Z` |
| Syntax highlight | `⌘L` | `Ctrl+L` |
| Edit / duplicate pipeline | `⌘⇧E` / `⌘⇧D` | `Ctrl+Shift+E` / `Ctrl+Shift+D` |
| Save / edit | `⌘S` / `⌘E` | `Ctrl+S` / `Ctrl+E` |
| Refresh | `⌘R` | `Ctrl+R` |

See [`docs/manual-verification.md`](docs/manual-verification.md) for the real-Raycast macOS/Windows and light/dark visual verification checklist and current status.
