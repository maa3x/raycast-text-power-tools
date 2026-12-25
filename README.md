# Text Power Tools for Raycast

A Raycast extension porting all **269** commands from [qcz/vscode-text-power-tools](https://github.com/qcz/vscode-text-power-tools) (`v1.51.0`).

See [COMMANDS.md](./COMMANDS.md) for the complete catalog of every command ID, title, category, and parameter.

## Entry Points

- **Text Power Tools** (`index`) — Browse, search, preview, and run all 269 commands.
- **Filter & Extract Lines** (`filter-lines`) — Grep/filter by string, regex, or selection; extract with regex replacements; count occurrences.
- **Change Case & Transform** (`change-case`) — Case conversions, separate words, trim, pad/affix, format as table, join/split, repeat.
- **Sort Lines** (`sort-lines`) — Sort case-sensitively, by column, length, word/grapheme count, last word, semver, IP/CIDR, decimal, hex, shuffle, or reverse.
- **Encode, Decode & Convert** (`encode-decode`) — URL, HTML/XML entities, JSON escape/string, Unicode escapes, Base64, Punycode, decimal/hex (with 8/16/32/64-bit arithmetic), increment/decrement, and Zalgo.
- **Generate Fake Data** (`generate-fake-data`) — Random items, ranges, character strings, GUIDs, IPv4/IPv6, WGS84 coordinates, Lorem Ipsum, and localized names.
- **Insert Numbers, Dates & Sequences** (`insert-data`) — Dates/timestamps/paths, decimal/hex/Roman sequences, line numbers, letters, Greek letters, NATO phonetic, months, and days.
- **Remove & Clean Text** (`remove-clean`) — Whitespace, newlines, duplicates, unique-only, random sampling, empty/blank lines, control chars, and ANSI escape codes.
- **Text Slots & Spread Paste** (`text-slots`) — Persistent text slots (1–5) and spread-paste from clipboard.

## Features

- Automatically uses **Selected Text** (falling back to **Clipboard**), or switch to **Custom Input**.
- **Chain transformations**: press `⌘⇧U` on any result to feed the output directly back as the next input.
- **Live Preview** (`⌘P`) right inside the command list.
- **History & Text Slots** persisted with Raycast `LocalStorage`.
- Full Vitest unit test suite verifying **269/269 parity** with `vscode-text-power-tools`.

## Development

```bash
npm install
npm run typecheck
npm test
npm run build
npm run dev
```
