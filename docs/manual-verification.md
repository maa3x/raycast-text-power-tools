# Manual Verification Checklist

This file records the manual checks that require an interactive Raycast host. Automated checks are listed first for traceability. Do not mark a row as passed until it is exercised in real Raycast on that platform.

## Automated checks (local workspace)

Run from the repository root:

```bash
npm run typecheck
npm test
npx eslint src
npm run sync-manifest
npm run benchmark
```

Expected last verified result (see `CHANGELOG.md`): typecheck pass, 369 tests pass across 75 suites, eslint src pass, manifest sync produces no diff, lint passes with one advisory title-case warning, build succeeds, and the benchmark report is generated.

## Real Raycast — macOS

| Check | Steps | Status |
| --- | --- | --- |
| Selection vs clipboard vs no selection | Select text, run `index`; then copy-only clipboard, then clear selection; verify navigation title/source label and preview header show Selection / Clipboard / Empty accurately. | Pending — interactive Raycast environment unavailable in this sandbox |
| Direct commands | Run `cmd-clear-filter-history` and `cmd-filter-lines-exclude` with no arguments; verify they open the form. Run `cmd-filter-lines-exclude` with a filter argument and verify direct execution. | Pending |
| Instant no-view commands | Configure options for Reverse Lines / Shuffle Lines / Slugify / Reverse Text in the browser, then invoke each `no-view` command directly; verify browser options do not leak and saved browser options remain unchanged. | Pending |
| Shortcut conflicts | In Browser, Option List, Convert Case, Pipelines, Regex Tester, Recent Outputs, Text Slots, and Result View check `⌘↩` preview and `⌘⇧↩` paste, plus the primary action's implicit Return key. Verify no duplicate paste/preview effect. | Pending |
| Light and dark themes | Inspect icons, color swatches (Convert Color), diff +/- markers, pipeline badges, and long markdown output in both themes. | Pending |
| Persian/RTL + numbers | Run Count Stats, Reverse Text, Trim, and Convert Color on `سلام دنیا 123` / mixed Persian+digits; verify numbers and labels remain readable and code fences keep direction. | Pending |
| File paths | Run Extract Patterns (`filepaths`), Slugify, and Recent Outputs on Unix and Windows paths; verify paths wrap/display without bidi corruption. | Pending |
| Multi-line code | Run Prettify / Minify and Option List previews on multi-line JSON/JS; verify fenced code and full/partial preview labels. | Pending |
| Repeat Last Operation | Trigger `⌘⇧L` in the main browser and the Repeat Last Operation action in Recent Outputs (including when history is empty); verify it uses fresh input and does not inherit a browser chain. | Pending |
| Sample images | Capture representative screenshots for README/store metadata using synthetic test data only. | Pending |

## Real Raycast — Windows

| Check | Steps | Status |
| --- | --- | --- |
| Windows shortcut equivalents | Verify `Ctrl+Enter` preview, `Ctrl+Shift+Enter` paste, `Ctrl+Shift+U` use-as-input, `Ctrl+D` diff, `Ctrl+Shift+P` preview toggle, `Ctrl+Shift+F` pin, `Ctrl+Shift+H` history, `Ctrl+Shift+L` repeat, `Ctrl+Shift+R` reset/regenerate/replace, `Ctrl+Shift+Z` undo, `Ctrl+L` syntax highlight, `Ctrl+Shift+E`/`Ctrl+Shift+D` pipeline edit/duplicate, `Ctrl+G` configure. | Pending — Windows host unavailable |
| Selection / clipboard / empty input | Repeat the source-label and compare-safety checks on Windows. | Pending |
| Light and dark themes + RTL/path checks | Repeat the visual checks on Windows. | Pending |

## Known non-blocking notes

- The local sandbox is macOS arm64 (Node.js harness) and has no interactive Raycast host; rows above intentionally remain **Pending** rather than being claimed as verified.
- `npm run lint` and `npm run build` both ran successfully in the current environment; the only remaining lint output is the advisory Title Case warning for the existing `Lines to Code List / SQL IN` command title.
