# Text Power Tools Changelog

## [Initial Version] - {PR_MERGE_DATE}

- 84 orthogonal text manipulation commands across 13 category browsers plus `index`, `pipelines`, and `recent-outputs` (100 total entry points: 80 `view`, 4 instant `no-view` commands: Reverse Lines, Shuffle Lines, Slugify, Reverse Text).
- Phases 5–8 upgrades:
  - New commands: **Compare Texts & Lists**, **Multi-Step Find & Replace**, **Apply Variable Template**, **CSV Column Tools**, **Parse Logs (JSONL / KV)**, and **Convert Data Types**.
  - Upgraded tools: JSON Path extraction (`jsonTransform`), RFC-4180 CSV column tools, SQL IN chunking, timezone & Persian/Jalali dates, auto-detected language pre-selection (`prettifyMinify`), color alpha & light/dark background contrast preview (`convertColor`), suspicious character position jumper (`inspectText`), multi-sample regex test cases (`regexTester`), scoped/age-based history clearing (`clearFilterHistory`), and slot append mode with separator (`setTextSlot`).
  - Workflow & privacy: Named tool presets (save, load, rename, duplicate, delete), **Repeat Last Operation** (`⌘⇧L`, never storing input text or `persist:false` secrets), slot names and relative last-updated timestamps, pipeline step enable/disable toggles and **Run Up to This Step** (disabled sensitive steps remain private while skipping signing key prompts), explicit `Full Result` / `Sample` / `Source` status labels in Result View, and consistent `⌘↩` preview / `⌘⇧↩` paste shortcuts.
