# Text Power Tools — Phase 2 Baseline Benchmark

Generated: 2026-12-28T08:12:50.162Z

## Environment

- Extension version: local workspace
- Node.js: v26.15.1
- OS: darwin 27.3.0 (arm64)
- CPU: Apple M1 Pro (8 logical cores)
- Total memory: 16.0 GiB
- Iterations per cell (after cold run): 30
- Chain shape: 5-step base chain repeated to 5 or 50 steps
- Preview: `retainStepOutputs=false` (selected/first result); Full: `retainStepOutputs=true`

## Results

| Scenario | Chains | Mode | Cold ms | Median ms | p95 ms | Peak heap Δ MB | Peak RSS MB | Output chars |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| short-text | 5 | preview | 0.59 | 0.05 | 0.36 | 0.03 | 220.1 | 70 |
| short-text | 5 | full | 0.05 | 0.04 | 1.43 | 0.01 | 220.1 | 70 |
| short-text | 50 | preview | 0.08 | 0.08 | 2.59 | 0.07 | 220.1 | 70 |
| short-text | 50 | full | 0.88 | 0.07 | 0.61 | 0.07 | 220.1 | 70 |
| 10k-lines | 5 | preview | 8.52 | 8.03 | 20.30 | 18.84 | 226.6 | 372228 |
| 10k-lines | 5 | full | 7.84 | 7.79 | 11.96 | 18.84 | 229.9 | 372228 |
| 10k-lines | 50 | preview | 59.28 | 59.09 | 60.76 | 4.31 | 230.4 | 372228 |
| 10k-lines | 50 | full | 59.57 | 59.00 | 62.64 | 17.80 | 261.4 | 372228 |
| valid-json-over-2000 | 5 | preview | 0.12 | 0.11 | 0.13 | 0.14 | 226.9 | 8862 |
| valid-json-over-2000 | 5 | full | 0.11 | 0.11 | 0.13 | 0.14 | 226.9 | 8862 |
| valid-json-over-2000 | 50 | preview | 0.25 | 0.27 | 0.28 | 0.49 | 226.9 | 8862 |
| valid-json-over-2000 | 50 | full | 0.27 | 0.27 | 0.29 | 0.49 | 226.9 | 8862 |
| invalid-json-over-2000 | 5 | preview | 0.11 | 0.11 | 0.13 | 0.14 | 226.9 | 8855 |
| invalid-json-over-2000 | 5 | full | 0.10 | 0.11 | 0.13 | 0.14 | 226.9 | 8855 |
| invalid-json-over-2000 | 50 | preview | 0.26 | 0.26 | 0.30 | 0.48 | 226.9 | 8855 |
| invalid-json-over-2000 | 50 | full | 0.28 | 0.27 | 0.33 | 0.48 | 226.9 | 8855 |
| emoji-rtl | 5 | preview | 0.15 | 0.14 | 0.16 | 0.19 | 226.9 | 4550 |
| emoji-rtl | 5 | full | 0.14 | 0.14 | 0.16 | 0.19 | 226.9 | 4550 |
| emoji-rtl | 50 | preview | 0.70 | 0.73 | 0.75 | 1.29 | 226.9 | 4550 |
| emoji-rtl | 50 | full | 0.73 | 0.72 | 0.75 | 1.29 | 226.9 | 4550 |

## Correctness & Responsiveness Checks

- 20 rapid tool switches (latest selection wins): **PASS** (final selection index 19)
- Output sizes recorded above confirm the full chain output is produced for both 5- and 50-step chains.

## Notes

- Measurements are local Node.js harness timings of the shipped transform and pipeline code, not Raycast UI frame timings.
- Preview timings use the same `runPipeline(..., retainStepOutputs=false)` path as `PipelineWorkbench` preview.
- Real Raycast macOS/Windows shortcut and visual-theme verification remains in the manual checklist.
