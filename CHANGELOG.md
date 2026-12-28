# Text Power Tools Changelog

## [Initial Version] - {PR_MERGE_DATE}

- 84 orthogonal text manipulation commands across 13 category browsers plus `index`, `pipelines`, and `recent-outputs` (100 total entry points: 96 `view` entries — 80 flat view commands, 13 category browsers, `index`, `pipelines`, and `recent-outputs` — plus 4 instant `no-view` commands: Reverse Lines, Shuffle Lines, Slugify, Reverse Text).

### Phase 1 — Delivery correctness & privacy

- Separated computation from delivery: output history records only after a successful copy/paste; previews, diffs, sample inputs, failed deliveries, and intermediate pipeline steps never commit history.
- Generator previews stay stable until the input, option, or regenerate action changes; the exact displayed full result is delivered.
- Sensitive tools (`JWT`, `Random String`, `Redact/Obfuscate`) and user-private commands are excluded from history; any chain containing a sensitive step is private even if that step is disabled.
- `persist: false` parameters (JWT secret, slot content, compare second input, case occurrences, prettify auto-detect) are stripped from sticky params, presets, last-operation records, and saved pipelines; old saved values are sanitized on read.
- Storage reads now refuse to overwrite corrupt JSON with empty defaults (corrupt data is preserved and reported).

### Phase 2 — Speed & memory

- Selected option/pipeline previews compute lazily; intermediate pipeline outputs are retained only for detail views.
- Preview labels distinguish sample input, partial input/output previews, and full results; large JSON previews report the truncation limit instead of an invalid-JSON error.
- Added `npm run benchmark` and [docs/benchmark-report.md](docs/benchmark-report.md) covering short text, 10,000 lines, valid/invalid JSON >2,000 chars, emoji/RTL text, 5- vs 50-step chains, 30 iterations (cold, median, p95, peak memory), and 20 rapid switches.

### Phase 3 — Layout & appearance

- Shared command ordering for grid/list, actual input-source labels in Browser, Option List, Result View, Pipeline Workbench, Case Converter, and Regex Tester, local suggestions for JSON/URL/hex/rgb/hsl colors/ISO dates/Unix timestamps/multiline text, and duplicate-free search results.
- Search results show pin (`★`) and recent-use (`🕘`) badges; List/Grid track selection by command ID so refreshes keep the selected tool in place.
- Fixed truncated preview labels, added explicit suspicious-position context and homoglyph labels, and kept inspect-suspicious actions available in Result View.

### Phase 4 — Shortcuts & keyboard behavior

- Centralized macOS/Windows shortcut definitions and action availability in `src/components/shortcuts.ts` (preview `⌘↩` / `Ctrl+Enter`, paste `⌘⇧↩` / `Ctrl+Shift+Enter`, copy, diff, pin, history, repeat, use-as-input, reset, regenerate/replace, undo chain, syntax highlight, pipeline edit/duplicate).
- Quick paste stays unavailable when signing keys or required parameters are missing and for copy-only/copy-target operations; the Pipelines workbench hides paste when a signing key is required.

### Phase 5 — 78 existing tool upgrades

- Added/upgraded all 78 tools with new options, including count/dedupe/sampling, sort/JSON priority/depth, case exceptions/selective occurrences/unicode slugify, whitespace max blank lines, sanitize allowed controls, Unicode normalization reports, redact consistent labels, filter context/block exclusion, number/date/color/indentation/line-ending/encoding modes, format/join/content templates, encode/hash/JWT/URL options, generator ID prefixes/exclusions/coercion, and text slots.
- Bug fixes: max blank lines counts blank lines correctly; Adjust Numbers occurrence resets per line; Clear Filter History and Filter Lines (Exclude) open the parameter form instead of running destructively without an explicit choice; manual Prettify language no longer gets overridden by persisted auto-detect; Compare Texts & Lists blocks accidental clipboard self-comparison (including direct invocation and clipboard input source); URL & Query Dissector handles query-only inputs; multiline params render as `Form.TextArea`; Convert Color renders light/dark swatches; Convert Case TagPicker preselects all matches; Unicode Normalize `changedOnly` keeps normalized output and shows a pre-apply report.

### Phase 6–8 — Compare, data & automation

- Added **Compare Texts & Lists**, **Multi-Step Find & Replace**, **Apply Variable Template**, **CSV Column Tools**, **Parse Logs (JSONL / KV)**, and **Convert Data Types**.
- Upgraded tools: JSON Path extraction (`jsonTransform`), RFC-4180 CSV column tools, SQL IN chunking, timezone & Persian/Jalali dates, color alpha & light/dark contrast preview, suspicious character context/position jumper, multi-sample regex test cases, scoped/age-based history clearing, and slot append mode with separator.
- Workflow & privacy: Named tool presets with duplicate-name overwrite confirmation (save, load, rename, duplicate, delete), **Repeat Last Operation** exposed from both the main browser and the separate Recent Outputs view (without inheriting browser chain state; Raycast's hard 100-command manifest cap prevents a 101st top-level command), slot names and relative timestamps, pipeline step enable/disable toggles (including temporary overrides on built-in presets), **Run Up to This Step** on built-in and custom pipelines using the workbench's active input source, partial history recording only steps 1..N, explicit `Full Result` / `Sample` / `Source` / `Truncated Matches` labels, and consistent preview/paste shortcuts.

### Tests, limitations & open items

- Automated: `npm run typecheck`, `npm test` (369 tests, 75 suites), `npx eslint src`, `npm run sync-manifest`, `npm run lint` (one existing advisory title-case warning for `Lines to Code List / SQL IN`), and `npm run build` pass. New coverage includes all 16 Count/Sort/Change Case tools' Phase 5 options, instant `no-view` parameter isolation, Generate IDs/prefix/separator, Random String exclusions, JSON >2,000-char preview limits, Repeat Last Operation, corrupt storage preservation, compare source safety, and grouped `CommandBrowser` sections.
- Manual real-Raycast verification on macOS and Windows (shortcut interactions, light/dark theme, Persian/RTL alongside numbers, file paths, multi-line code, sample images) is tracked in [docs/manual-verification.md](docs/manual-verification.md); items requiring an interactive Raycast host remain open until run there.
- `ray lint` / `ray build` require the Raycast CLI configuration in `~/.config/raycast`; if unavailable in a sandbox, run them in an authorized environment.
