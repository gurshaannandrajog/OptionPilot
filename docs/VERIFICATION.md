# Calculator V2 recovery verification

4 December 2026 · OP-CAL-V2-REC · OptionPilot 2.0.0 pre-release audit, subsequently merged and released

The [14 December final desktop refinement report](#increment-0-final-desktop-refinement) records the WP-E through WP-J results.

## Automated checks

Executed on Windows with Node.js 22.19.0 and npm 10.9.3.

| Command | Result |
|---|---|
| `npm.cmd test` | 50 tests passed in four suites. |
| `npm.cmd run build` | TypeScript project checks and Vite production build passed. |
| `git diff --check` and `git diff --cached --check` | Working-tree and staged diff checks passed. |
| `git apply --cached --reverse --check <original patch>` | Passed as a read-only check. The original staged candidate was preserved. |

The suites cover the V1 pricing and Greek fixtures, normal CDF, parity, zero volatility and expiry, expected-move bands, FX and quote equivalence, range extrema and shared entry inputs, fees, ROI, stop and capital sizing, decimal lot boundaries, validation, scenario recovery and UI state. Regression checks include ₹10 fixed and 1% percentage fees on both sides, adding entry fees to capital sizing, the 0.3-contract decimal lot boundary, an interior Greek extremum, independent signed IV changes and invalid or overflowing inputs. Storage checks cover V1 and staged V2 records, ambiguous and malformed exports, idempotent recovery, preservation of draft metadata and scope-limited clearing.

## Browser checks

Headless Chrome rendered the local production preview at 1440 × 900 desktop and 360 × 800 mobile emulation. Both layouts fit horizontally. The desktop sidebar collapsed and reopened. The mobile drawer opened, moved keyboard focus and restored focus on Escape. Light and Dark settings applied, and System followed the emulated light and dark preferences. A USD/INR range scenario with decimal exposure and a negative IV change produced four result cards and three expected-move bands. Changing quantity left the total premium quote's reference exposure fixed. The mobile draft survived reload. Screenshots were reviewed at both widths.

A physical phone, additional browsers, a hosted preview, and an assistive technology audit were outside these checks. Exchange product conventions and the hypothetical fee model were not verified against CoinDCX. Sampled results retain the limitations described in the [calculator architecture](OPTIONCALC_ARCHITECTURE.md).

## Final audit corrections

Executed on Windows with the repository's installed Node.js/npm toolchain after the zero-volatility Greek and V3 storage safeguards were added.

| Command/check | Result |
|---|---|
| `npm.cmd test` | 60 tests passed in four suites. This includes deterministic call/put Greek fixtures, zero-volatility kink and expiry conventions, discounted rate/carry sensitivities, malformed V3 storage write blocking, mixed valid/invalid record preservation, UI recovery notices, and clear-data scope. |
| `npm.cmd run build` | TypeScript project checks and Vite production build passed. |
| Targeted browser check of the storage warning | Not performed in this run: the computer-use browser inventory exposed no browser or app surface. The storage recovery warning and blocked-write interaction are covered by the React/jsdom interface regression tests. |

The project owner subsequently reports completing manual browser verification of the corrected V3 saved-record preservation behavior in an isolated InPrivate session. This is owner-reported acceptance, not a browser check independently executed by Codex.

Independent zero-volatility expected values include a one-year call at spot 110 / strike 100: price 10, delta 1; a one-year put at spot 90 / strike 100: price 10, delta −1; and at the zero-rate forward kink: call/put deltas +0.5/−0.5 and vega 0.3989422804 USD per BTC per IV percentage point. With rate 5%, carry 2%, two years remaining, a call at 100 / 100 has deterministic price 5.5952021116, delta 0.9607894392 and theta/day −0.0071304335. A put at spot 80 / strike 100 has price 13.6205866714, delta −0.9607894392 and theta/day 0.0081833534. Gamma is zero away from the kink; at the kink the classical derivative is undefined and zero is reported as a sentinel. The complete conventions are recorded in the [calculator architecture](OPTIONCALC_ARCHITECTURE.md).

For storage, malformed or unsupported V3 list data remains byte-for-byte untouched and blocks saved-plan mutations. When an otherwise valid V3 list contains individual undecodable records, valid records remain usable and those records are carried forward unchanged as JSON values during save, rename and delete operations. The UI explains the protection; explicitly confirmed calculator clearing remains scoped and preserves unrelated settings.


# Platform Increment 0 implementation report

4 December 2026 · OP-IS-000 v1.1 · SHA bdf8a642d7ff2e1faf4130df07543edbf9434785

## Baseline and scope

The work began on `feature/platform-increment-0-ui` at the released main merge for PR #2. The initial tree contained three untracked v1.1 review copies for architecture, roadmap and development workflow. They were preserved. GitHub’s remote annotated `v2.0.0` tag resolves to the merge. The local checkout initially contained only the v1.0.0 tag. The branch HEAD and the Git index were preserved. The implementation is available as a working-tree diff.

The Windows baseline passed `npm.cmd test` with 60 tests in four suites and `npm.cmd run build` with Node.js 22.19.0 and npm 10.9.3.

## Requirements traceability

| Increment requirements | Implementation and evidence | Platform trace |
| --- | --- | --- |
| UI-001–009, UI-036–045, UI-053–054 | Shared shell, six category pages, typed asset/page registry, Bitcoin pages, direct routes and aliases, settings and theme, report outline, calculator reuse and utility placeholders | FR-054, FR-058, FR-063, FR-098, FR-105, FR-109 |
| UI-010–022, UI-055–061 | Three presets, independently configurable section and item rectangles, searchable catalogues, section and item visibility, context actions, valid drop previews, linked charts, conversion and information panels | FR-051, FR-055, FR-059, FR-105–106, FR-110–113 |
| UI-013–015, UI-023–030, UI-063, UI-065 | Candlestick, line and area chart, nine intervals, native chart navigation and keyboard buttons, default panes, selectable DMI, configurable indicator and overlay settings, levels, expanded view and optional synchronization | FR-052–053, FR-104, FR-115 |
| UI-031–035, UI-046–052 | Page links and inspection drawer or bottom sheet, synthetic values and series, source and time labels, and genuine empty states | FR-013, FR-058, FR-060, FR-101, FR-106–108 |
| UI-062–064 | Separate dashboard and chart template directories and last-used settings, validated layouts, scoped mutations and independent snapshots | FR-114 |
| UI-066, UI-NFR-01–13 | Responsive token-based layout and Inter, provisional light theme, keyboard actions, standalone build, calculator record compatibility | NFR-007, NFR-013–015, NFR-022–025 |

The table traces the Increment 0 scope. UI-017–021, UI-034, UI-038–042, UI-044 and UI-049–052 use demonstration or empty content where underlying services are deferred. Live ETF session and report status, source links for real news, freshness classifications derived from feeds, market-history queries, real signal outputs, and Workspace 2 analytical details belong to later increments. The product-level FRs for reporting, historical analysis, feed reliability and financial algorithms remain partially covered or deferred. Compact charts show indicator panes in expanded view. Synchronization is opt-in and requires overlapping observation times. Dashboard templates in the global directory are offered on compatible pages. Browser-local preferences and last-used layouts are stored per profile.

## Dependencies and implementation choices

| Addition | Reason |
| --- | --- |
| React Router 7.18.7 | Provides browser history and client routing for assets, named page paths and compatible aliases. React 19.3.1 meets its React 18 peer floor. |
| TradingView Lightweight Charts 5.3.0 | Renders interactive financial series, linked time panes, chart scaling and resizing without a React wrapper. The distributed attribution and Apache-2.0 license are included with the app. |
| Fontsource Inter Variable 5.3.0 | Serves the approved font as static assets. The SIL OFL is packaged alongside the font. |

React Grid Layout v2 was evaluated and left out of the dependency tree. Its bounded layout, responsive and external-drop APIs would still need coordination for nested fixed rectangles, keyboard controls and lossless conversion. The implemented CSS grid uses the same validator for pointer, keyboard and stored configurations. See the [architecture record](PLATFORM_ARCHITECTURE.md) for compatibility and license links.

On dependency install npm reported existing engine warnings for jsdom 31.0.1 and its serializer under Node 22.19.0. Tests passed on that version. The README gives the supported Node 22 development-tooling floor. The runtime application remains static and uses no market API.

## Executed verification

| Check | Result |
| --- | --- |
| `npm.cmd test` | 74 passed in seven suites, zero skipped. Retains the original 60 tests. Adds rectangle bounds, collision, drag/resize geometry, chart conversion and compaction, route and theme checks, template persistence, malformed-storage recovery, chart visibility and calculator record preservation. |
| `npm.cmd run build` | TypeScript and Vite production build passed. The financial chart is bundled separately and loaded on demand. |
| Git diff whitespace and index | `git diff --check` and `git diff --cached --check` passed. |
| Desktop production preview in Edge, 1440 × 900 | Verified dark tokens, required pane rendering, DMI visibility, expanded chart, fitted primary grid, keyboard collision rejection, pointer drop into Graphs, conversion and restore, and dashboard/chart storage through refresh. |
| Tablet and mobile Edge emulation, 820 × 1000 and 360 × 800 | Verified horizontal fit, mobile drawer and Escape focus return, Light appearance, Empty mode and chart empty state. |
| Navigation and calculator | Verified category/asset paths, keyboard global search, back/forward, direct URL reload, a legacy market path and draft continuity between calculator entry points. The final browser run reported zero uncaught errors. |
| Word review copies | Rendered and visually reviewed 31 pages across four versioned copies. |

During development, the restricted npm fetch required approved network access. TypeScript initially rejected a template list union and untyped chart formatter callbacks. Both were corrected. Browser verification exposed focus handling and cross-grid pointer issues, which were corrected before the final smoke run. The document renderer initially lacked LibreOffice, and the fallback Word automation stalled. The copies were subsequently rendered with LibreOffice and reviewed after correcting the revision tables and title styling.

This run used headless Chromium Edge and emulated viewport sizes. Physical-device touch interactions, other browsers, full assistive technology review, exhaustive chart synchronization across timeframes and hosted Cloudflare preview remain unverified. Cloudflare’s root index fallback supports client routes when there is no top-level 404 page. The preview verified local routing. [Cloudflare Pages serving behavior](https://developers.cloudflare.com/pages/configuration/serving-pages/)

## File inventory

- Entry points and tooling modified: `index.html`, `package.json`, `package-lock.json`, `src/main.tsx`, `src/App.tsx`.
- Added platform composition and style: `src/platform/Platform.tsx`, `AssetWorkspace.tsx`, `Workspace.tsx`, `registry.ts`, `preferences.ts`, `demo.ts`, `Modal.tsx`, `Catalogue.tsx`, `platform.css`.
- Added grid, templates and chart modules under `src/platform/`: `grid.ts`, `GridControls.tsx`, `configuration.ts`, `chartConfig.ts`, `templateStorage.ts`, `Templates.tsx`, `charts/FinancialChart.tsx`, `charts/ChartCanvas.tsx`, `charts/chartSync.ts`.
- Added tests: `tests/platform-app.test.ts`, `tests/platform-grid.test.ts`, `tests/platform-templates.test.ts`.
- Updated canonical documentation: Platform SRS Iteration 3 v3.0, Platform Architecture v1.2, Increment 0 v1.1, Roadmap v1.2 and Project Status. Updated README, changelog, release/verification notes and the calculator SRS release label.
- Added review copies in `docs/review-copies/`: `srs/OptionPilot_SRS_Iteration_3.docx`, `architecture/OptionPilot_Platform_Architecture_v1.2.docx`, `increments/OptionPilot_Increment_00_UI_v1.1.docx`, `roadmap/OptionPilot_Roadmap_v1.2.docx`.
- Added `public/licenses/` copies for Inter, React Router, Lightweight Charts and TradingView’s notice.

## Local reproduction and release proposal

Run the following from the repository on Windows.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Open the URL printed by Vite. Choose Crypto → Bitcoin. Use Layout to expose move/resize handles and rectangle controls. Use each section’s search or action menu to add, hide or link items. The top-level Templates control edits dashboard layouts. Chart templates live on each chart toolbar. Use Settings for Light, Dark, System or Empty mode. Check both `/calculators` and `/assets/bitcoin/strategies/options` with an isolated profile when testing storage.

Proposed version: **3.0.0** for the new platform entry point. After explicit approval, bump package and lockfile, run tests and build, create the local commit with the existing author identity, push the feature branch and open a PR. Review CI and Cloudflare preview. An approved main merge can trigger the tagged GitHub Release. Verify the release and production deployment separately and keep the V2.0.0 source baseline and previous Cloudflare deployment as rollback points.

# Increment 0 workspace refinement report

5 December 2026 · OP-IS-000 v1.2 · `feature/platform-increment-0-ui` · `bdf8a64`

## Root cause

The first workspace switched to a vertical stack at browser dimensions of 1060 px wide or 660 px high. It used whole-window media queries and a fixed primary minimum height even though the useful region is the scrollport beside the sidebar and below the topbar. This could stack all three sections in a window with ample workspace or delay fitting during browser zoom.

The revised layout observes the scrollport and the overview and status heights. At 700 px of usable width and 390 px of remaining grid height, the primary grid fits the scrollport exactly. CSS constrains the three tracks in each direction and uses the scrollport’s current height during resize and zoom. Short metric cards use compact readings, and chart and market contents scroll internally when needed. Workspace 2 starts below the primary grid. Narrower or shorter workspaces use the stacked layout.

## Implementation

- `grid.ts` owns pure geometry. It validates rectangles, keeps sizes during direct swaps and moves, and deterministically repacks neighbours when needed. Resizing can compact neighbouring windows to their supported minimums. The complete candidate is validated before it replaces the stored layout.
- `gridGesture.ts` and `GridControls.tsx` handle measured grid snapping, a six-pixel threshold, pointer capture, overlays, all eight resize directions, Escape cancellation and keyboard actions. `Workspace.tsx` renders the nested regions and keeps transient previews separate from configuration. Mouse drag starts on a metric surface or the chart or region heading. Chart plots and interactive controls retain their own pointer behaviour.
- `useWorkspaceSpace.ts` and `platform.css` fit the outer grid and apply the canvas-coloured inner headings. Bitcoin Overview and Workspace 2 retain their black headers in Dark mode. The reset layout fills the Graphs region with the initial chart.
- `registry.ts`, `configuration.ts`, `chartConfig.ts`, `demo.ts`, `Catalogue.tsx`, `AssetWorkspace.tsx`, and the two chart components add independent synthetic indicator graphs. DMI, MACD and Stochastic RSI support multiple series in their own panels. The chart catalogue can attach a pane or add a standalone graph. The latter keeps its own geometry, timeframe, settings and chart-template association.
- The preset selector and numeric rectangle form were removed. The original geometry is available via dashboard reset. The existing v1 keys and named templates are compatible. Legacy preset-selected coordinates are retained, and redundant labels are discarded when a valid working configuration is saved. The layout lock disables direct geometry edits. The existing chart, appearance and calculator data paths are retained.
- Retained the custom CSS Grid and placement engine. The fixed nine-cell search remains bounded and works with the same rules for outer regions, internal windows, keyboard controls and validation after load. This refinement adds no dependency.

The revised requirements are UI-010–011, UI-056, UI-066–068, FR-059, FR-105, FR-110, FR-114–115, and NFR-025. Updated Platform SRS Iteration 3 v3.1, Platform Architecture v1.3, Increment 0 v1.2, Roadmap v1.3, Project Status and README. Earlier Word review copies are retained as issued.

## Verification

| Check | Result |
| --- | --- |
| Starting Increment 0 working tree | 74 tests passed in seven suites. |
| Final `npm.cmd test` | 84 tests passed in seven suites, including the 60 calculator regressions. New cases cover swaps, minimums, all eight resize directions, compaction, rejection, locking, persistence and independent indicator graphs. |
| `npm.cmd run build` | TypeScript and Vite production build passed. |
| Edge fitted desktop | At 1024 × 620 with the sidebar expanded, the usable scrollport was 789 × 556 CSS px. All three regions fit. At 910 × 625, expanding the sidebar caused stacking and collapsing it restored the grid in a 895 × 561 scrollport. |
| Edge native 125% page zoom | At a 1280 × 700 display emulation, Edge zoom reduced the usable scrollport to 792 × 496 CSS px. All three regions fit. |
| Edge mouse interaction | Verified card swaps and a live displaced-target preview, no writes during preview, Escape, layout lock, inner edge resize, outer unequal swap, outer corner resize and compaction, source-card retention when dragged to Graphs, chart pan isolation, DMI chart geometry/timeframe reload, Markets reorder and resize, and Workspace 2 swaps. |
| Edge responsive layouts | Verified tablet width at 768 px, mobile at 360 × 780, and zero uncaught browser errors in the production preview. |
| Git | Working-tree whitespace checks passed, index empty, HEAD preserved. |

A first unit run exposed an incorrect expected origin for the nearest legal rearrangement. The final test asserts the deterministic result. Initial Edge checks exposed a stale inline height during native zoom. The grid now derives its fitted height directly from the CSS scrollport.

The attachment contained the text brief. Desktop verification therefore used the measured Edge viewports above. Physical-device touch, other browser engines, screen readers, and exhaustive synchronization across different chart intervals remain unverified. Pointer edge resizing is available in Grid presentation. Vertical list and horizontal strip previews permit reordering and retain keyboard and context geometry actions. Mobile uses a stacked view and accessible geometry actions.

## Local review

Run `npm.cmd run dev` and choose **Crypto → Bitcoin**. Drag the metric surface or a panel heading. Drag an edge or corner to resize in Grid presentation. Use **Layout** for presentation, visibility and synchronization, and **Templates → Reset current** to restore the original geometry. Focus a window and use arrow keys to move it, Shift and arrows to resize, or Shift and Alt with arrows to resize from the opposite edge. Use the chart’s Indicators catalogue to compare the pane and standalone options.

To repeat the browser smoke checks, run `npm.cmd run build` and `node tests/browser/workspace-smoke.mjs` with Microsoft Edge installed. The script uses a disposable browser profile and writes screenshots under `node_modules/.cache/optionpilot-workspace-smoke`. Set `OPTIONPILOT_EDGE` if the installed binary uses a different path.

All refinement changes are local and uncommitted. The software version remains 2.0.0.

## Dynamic workspace refinement execution

14 December 2026 · `feature/platform-increment-0-ui` · base `bdf8a64` · software `2.0.0`

The index was empty at intake and the working tree already contained local Increment 0 source, tests, documentation and review copies. Baseline `npm.cmd test` passed 84 tests in seven suites. `npm.cmd run build` passed. These results establish the existing local baseline.

| Package | Test-first and implementation evidence |
| --- | --- |
| WP-A geometry | Six targeted cases first failed against baseline-shaped entry points. Failures exposed fixed dimensions, missing measurement-aware selection, missing projection and absent reflow results. After parameterizing the engine and implementing deterministic placement, the six cases and 11 fixed-grid regressions passed together. The seeded geometry test runs 250 cases. |
| WP-B state and persistence | Five new state cases first failed on missing versioned structure, scoped identity, migration recovery and panel semantics. The five and five existing template regressions passed after adding the v2 state boundary. Follow-up seeded scope checks run 250 edits with deep equality for unaffected state. |
| WP-C composition and interaction | Three integration cases first failed because the second workspace and v2 composition were absent. All passed after integrating both primary instances and preserving fixed Workspace 2. Existing application fixtures were adapted to scoped storage and controls. The keyboard regression uses one visible migrated card to create a legal one-cell move. Impossible full-grid moves remain covered by geometry rejection tests. |
| WP-D focus and graph boundary | The new focus test first failed at the missing minimize action. After implementing transient focus and 54-cell projection, the targeted platform and integration run passed 12 checks. Later checks exercise resize overflow and suppression, compatible cross-page loads, atomic write failure, and unchanged other scopes. Browser and latency checks use requirements-derived scenarios on a production build. Exploratory pointer and paint validation used test-after adaptation where old 3 × 3 coordinates no longer addressed the same target. |

### Evidence by requirement area

- **WT-01–12, WT-27** · Geometry and integration tests exercise supported cell capacities, two orientations, explicit bounds, collision rules, placement floors, repeat graphs, ordinary duplicate rejection, 54/55 cap, overflow retention and deterministic restoration. Browser evidence checks actual tracked gestures. The cap and invariants use generated fixtures independent of today's catalogue size.
- **WT-13–23, WT-28** · Scoped application, state and template tests cover initial empty 1B, one Workspace 2, independent chart settings, temporary focus, repeated migration, malformed v2 recovery, preservation of v1 and calculator records, and compatible workspace load. An injected storage-write failure returns rejection and keeps both workspace slices and information data unchanged. Chart and dashboard template paths share validated scoped writes, with dedicated existing single-chart regression.
- **WT-24–31** · Browser smoke, baseline test and production-build evidence are recorded below. Basic device emulation and production preview do not establish physical-device, independent accessibility, or cross-browser acceptance.

### Automated and browser results

- Final `npm.cmd test` passed **102 tests in ten suites**, including the existing 60 calculator tests. `npm.cmd run build` passed using Node 22.19.0 and npm 10.9.3. The index remained empty.
- The final production Edge smoke run passed 1024 × 620 and 910 × 625 desktop layouts and sidebar transitions, valid swap previews, Escape and lock behaviour, inner and outer resize, unequal outer swaps, linked chart drag, DMI geometry and timeframe persistence, individual chart modal focus return, List reorder, information-grid swap, two primary workspaces, temporary focus and basic tablet/mobile reflow. Native 125% zoom at 1280 × 700 yielded a measured 792 × 496 CSS px scrollport after device scale updated. The fitted grid and compact-card checks passed there. The profile used disposable storage. Independent owner acceptance and other browser engines remain open.

### Production performance measurement

Windows build 26200, Intel Core i5-10210U, eight logical processors and 8 GiB RAM. Headless Edge 159.0.4402.55 ran with GPU rendering disabled and no configured throttle. Vite served the production build at 1440 × 850, device scale 1 and zoom 100%. Both workspaces were seeded with the same configured graph count. Normal allocation allowed up to 24 placed charts per workspace. Headless, instrumented measurements describe this run and can differ from an interactive workstation.

Three repetitions attempted 54 CDP pointer moves per workspace. Geometry timings measure changed proposals. Main-thread Paint entries were matched with preview commit marks on the same thread and combined with input-to-commit duration. This measures browser paint work. It does not measure physical display presentation.

| Configured graphs per workspace | Mounted across both | Matched samples per run | Geometry p95 (ms) per run | Input-to-paint p95 (ms) per run |
| --- | --- | --- | --- | --- |
| 0 | 0 | 108 / 106 / 107 | 0.40 / 0.30 / 0.30 | 37.11 / 39.66 / 43.97 |
| 9 | 18 | 54 / 54 / 54 | 0.40 / 0.30 / 0.40 | 94.47 / 80.51 / 75.21 |
| 27 | 48 | 54 / 54 / 54 | 0.40 / 0.40 / 0.40 | 244.95 / 232.10 / 293.35 |
| 54 | 48 | 54 / 54 / 54 | 0.30 / 0.30 / 0.30 | 245.34 / 233.93 / 277.99 |

Geometry stayed below the provisional 8 ms target in the sampled runs. **The 33 ms preview-paint target was missed in every workload.** The browser harness restarted gestures when a rendered preview was unavailable before its next step. Dense profiles therefore yielded 54 samples per repetition, below the planned 100. Dense chart rendering and browser scheduling warrant follow-up. The cause has not been isolated. Ten focus/minimize/restore cycles returned from 48 mounted charts and 96 subscriptions to that same active baseline. Route exit left zero charts and zero subscriptions. A complete lifecycle matrix across every mode and renderer transition remains open. The ignored local artifact is `node_modules/.cache/optionpilot-workspace-smoke/performance.json`.

The timed build preceded the final chart-modal focus-return, shared-header and converted-chart capability adjustments. The timed fixtures used standalone graphs with no individual chart modal actions. The final checks cover the later changes. Retiming the final build and reaching the requested dense sample count remain follow-up work.

### Implementation files

- **Added platform modules** · `src/platform/workspaceGeometry.ts`, `workspaceState.ts`, and `workspaceDiagnostics.ts`.
- **Modified platform modules** · `AssetWorkspace.tsx`, `Catalogue.tsx`, `GridControls.tsx`, `Modal.tsx`, `Templates.tsx`, `Workspace.tsx`, `grid.ts`, `gridGesture.ts`, `platform.css`, `templateStorage.ts`, `useWorkspaceSpace.ts`, `charts/ChartCanvas.tsx`, `charts/FinancialChart.tsx`, and `charts/chartSync.ts`.
- **Added test files** · `tests/platform-dynamic-grid.test.ts`, `tests/platform-workspace-state.test.ts`, `tests/platform-dynamic-workspace.test.ts`, and `tests/browser/workspace-profile.mjs`.
- **Modified test files** · `tests/platform-app.test.ts` and `tests/browser/workspace-smoke.mjs`. No source or test files were deleted. The 60 calculator tests are unchanged.

### Manual desktop acceptance

1. Run `npm.cmd run dev`, open **Crypto → Bitcoin**, and check Workspace 1A, empty configurable 1B, and one Workspace 2. Open **Calculators** and **Options Buying** and verify an existing saved scenario is present.
2. Use **Layout** on 1A and 1B independently. Drag a card or chart heading onto an occupied tile. Resize an entity and an item using edges and corners. Check the preview, then press Escape and verify the stored layout stayed put. Compare an invalid move, a valid resize with overflow, lock, and keyboard move/resize.
3. Add items in List and Strip and switch to Grid. Shrink until overflow appears, inspect the retained count and settings, and expand to restore items. Try **OK** and **Do not show again**. After reload, the explanation preference may persist while the count and access remain available.
4. Add two graphs from the same definition and change one timeframe. Maximize and minimize an entity, restore from its header, and refresh. Try chart settings during focus, when geometry editing is disabled. Open and close the individual chart expansion modal.
5. Save and load a dashboard, a workspace, and a chart template. Check that each scope changes only its intended configuration. Try a compatible cross-page workspace template. Use a disposable browser profile for legacy, malformed-data and storage-write tests.
6. On desktop, collapse and expand the sidebar, try 125% browser zoom, then narrow and widen the window. Confirm restored desktop positions, readable basic stacking and usable navigation and scrolling.

## Increment 0 final desktop refinement

14 December 2026 · `feature/platform-increment-0-ui` · HEAD `bdf8a64` · package `2.0.0`

The initial working tree already contained the unstaged and untracked Increment 0 implementation, documents, fixtures and browser checks. Git porcelain reported 17 modified tracked paths and 27 untracked entries with directories grouped. It ended with 17 modified tracked paths and 31 untracked entries. The index stayed empty, and the branch and commit are unchanged. The seven business documents, calculator source, scenario storage and package version were preserved. Independent audit evidence was unavailable at intake. This report records the implementer's separate evidence review and leaves the independent audit and owner acceptance open.

| Package | Implementation and evidence |
| --- | --- |
| WP-E | Primary headers consolidate by container width. Entity settings expose presentation, directional position and size, timing, catalogue and focus controls. The workspace menu owns recovery, synchronization and reset. Edge checked fitted and narrow headers, direct swaps, valid previews, Escape, lock and nested resizing. |
| WP-F | Per-entity timeframes and optional overrides ship in compatible working snapshots. Edge checked Graphs inheritance, a custom interval, resetting to follow, and the actual restored logical range after refresh. Chart settings retain indicators, appearance, fit, positioning, item actions and individual expansion. The saved horizontal record is keyed by page, workspace, graph, dataset and interval. Supported manual primary price-scale persistence is implemented. Manual vertical-scale restoration across all scale modes and cross-interval range synchronization were outside the executed Edge checks. |
| WP-G | Workspace 2 preserves the independent normal 3×3 grid. Edge checked panel maximize and header restore. Interface tests also checked hide across reload and recovery, removal while focused, and primary workspace isolation. Applicable period preferences are stored without computing future analytical results. |
| WP-H | The page, each primary workspace and each chart have independent named-layout associations. Edge checked explicit workspace Save and dirty status. Automated checks exercised opt-in autosave, Save/Discard/Cancel, scope supersession, legacy compatibility, incompatible entries and atomic failures. Reset preserves templates. Working state remains automatic. Chart and workspace named associations are cleared when a parent snapshot replaces their configuration. |
| WP-I | Cards retain signed values and offer full values through the detail view and reading labels. Chart controls consolidate into settings. The chart-library attribution is retained. A dedicated preview subscriber avoids traversing the workspace render tree for each gesture frame. Offscreen canvas painting can be skipped by the browser. |
| WP-J | `npm.cmd test` passed all 109 tests in 11 suites, including all 60 calculator regressions. The production build passed. An overlapping preliminary test run timed out in a category navigation test. The isolated final run passed without changing its timeout. |

### Test-first record

Two new timeframe cases failed against the starting entry points because entity inheritance and override reset were absent. They passed after implementation. Further tests cover restoration for compatible and changed history, scope/cache isolation, retained legacy intervals, Workspace 2 focus and visibility, parent association supersession and dirty template transitions. Browser checks detected a responsive selector with excessive specificity and a range API that completed on the next chart render frame. The final browser run passed after the corrections.

### Final browser smoke

The final production assets passed headless Edge desktop at 1024 × 620 and 910 × 625 CSS pixels with sidebar changes, plus native 125% zoom at a 1280 × 700 viewport. At native zoom, the scrollport measured 792 × 496 CSS pixels. Edge also passed the 768 px tablet check and 360 × 780 mobile emulation with zero uncaught browser errors. Chart expansion and focus return, viewport restoration, catalogue reachability at narrow width and explicit named workspace Save were verified. These checks cover basic responsive behavior. Physical touch devices, additional browser engines and assistive technology were outside the executed checks.

Horizontal viewport access uses `ITimeScaleApi`. Manual price restoration uses `IPriceScaleApi` on the primary right scale when autoscale is disabled. [Lightweight Charts time scale](https://tradingview.github.io/lightweight-charts/docs/5.3/time-scale) and [price scale API](https://tradingview.github.io/lightweight-charts/docs/5.3/api/interfaces/IPriceScaleApi).

### Historical preview latency and chart lifecycle

The independent audit identified missing pressed-button state in the CDP helper. The earlier latency figures below came from a harness that repeatedly cancelled and restarted drags. They retain historical evidence of the harness defect. The corrected benchmark is recorded under [AUD-005](#increment-0-independent-audit-remediation).

The baseline was remeasured before optimization. Both timing runs used a local Vite production preview on Windows 10.0.26200, Intel Core i5-10210U, 8 logical processors, 8 GiB RAM and headless Edge 159.0.0.0 with GPU disabled. The test used a 1440 × 850 CSS viewport, scale 1 and 100% zoom. No CPU throttling was applied. The panel was seeded with repeat demo graphs in both primary workspaces.

The harness attempted 54 real CDP mouse moves per workspace per repetition, for three repetitions per workload. User Timing measures changed geometry candidates separately from the interval between pointer input and preview commit. Main-thread Paint events on the commit thread are matched to the marks and added to the input-to-commit duration. This estimates browser paint latency. Physical display presentation is outside the measurement.

Pointer interruptions reduced the painted sample count. The report uses actual sample counts and does not infer that all planned pointer moves produced usable samples. The normal 3×3 configuration allocates 24 graph positions per primary workspace, so the 27- and 54-graph fixtures exercise configured overflow as well as placed graphs. The dense List and Strip checks exercise the retained charts.

| Graphs configured per workspace | Mounted across both | Before samples | Before paint p95 (ms) | Final samples | Final geometry p95 (ms) | Final paint p95 (ms) |
| ---: | ---: | --- | --- | --- | --- | --- |
| 0 | 0 | 76 / 83 / 93 | 58.05 / 57.99 / 60.06 | 54 / 54 / 54 | 0.80 / 0.60 / 0.60 | 25.50 / 29.76 / 28.54 |
| 9 | 18 | 54 / 54 / 80 | 167.50 / 167.83 / 214.18 | 54 / 54 / 54 | 0.50 / 0.50 / 0.60 | 91.87 / 86.16 / 102.71 |
| 27 | 48 | 54 / 54 / 54 | 619.53 / 718.42 / 755.12 | 54 / 54 / 54 | 0.50 / 0.50 / 0.40 | 291.84 / 241.75 / 29.65 |
| 54 | 48 | 54 / 54 / 54 | 622.65 / 840.57 / 731.11 | 54 / 54 / 54 | 0.60 / 0.40 / 0.40 | 24.84 / 31.03 / 25.71 |

Baseline geometry p95 ranged from 0.30 to 0.60 ms. Final geometry stayed below 8 ms in every repetition. Final paint p95 met 33 ms in all 0- and 54-graph repetitions and one 27-graph repetition. It missed the target in all 9-graph repetitions and two 27-graph repetitions. The worst final matched paint sample was 378.69 ms at 27 configured graphs. The largest final 54-graph sample was 306.41 ms. Final repetitions yielded 54 painted events each against the planned minimum of 100. The full latency target remains open.

The trace showed rapidly increasing layer work during the harness restarts. At 18 mounted charts, aggregate Layerize time was 20.3–21.8 seconds per intermediate run with the isolated overlay and 13.6–15.4 seconds with offscreen canvas painting eligible for deferral. At 48 mounted charts it remained 51.8–60.9 seconds per final run. These are whole-run totals from the defective harness. A preview leaves the working and named snapshots unchanged.

Ten maximize, minimize and restore cycles returned to 48 charts and 96 subscriptions. The dense List and Strip modes each mounted 108 charts and 216 subscriptions across the two workspaces. Returning to Grid restored 48 charts and 96 subscriptions, and leaving the route disposed all charts and subscriptions. The first timing command finished all four workloads before its lifecycle check counted internal canvas elements as charts. The corrected lifecycle command counted chart containers and passed against the same production assets. The ignored local artifacts are `performance-baseline.json`, `performance-final.json` and `lifecycle.json` under `node_modules/.cache/optionpilot-workspace-smoke/`.

### File inventory

- Workspace and controls · `Workspace.tsx`, `AssetWorkspace.tsx`, `GridControls.tsx`, `GridPreviewLayer.tsx`, `gridGesture.ts`, `useWorkspaceSpace.ts`, `platform.css`.
- State and templates · `grid.ts`, `configuration.ts`, `workspaceState.ts`, `Templates.tsx`, `templateStorage.ts`.
- Chart renderer · `charts/FinancialChart.tsx`, `charts/ChartCanvas.tsx`, `charts/viewport.ts`.
- Tests · `tests/platform-refinement.test.ts`, `tests/platform-dynamic-workspace.test.ts`, `tests/platform-app.test.ts`, `tests/browser/workspace-smoke.mjs`, `tests/browser/workspace-profile.mjs`.
- Canonical records · SRS v3.3, architecture v1.5, Increment 0 specification v1.4, test plan v1.1, traceability v1.2, the requirements register, ADRs 0002–0004, project status, the engineering journal and this report. The three versioned specification review copies were regenerated and historical copies were retained. The Word content was compared against the Markdown and rendered for visual review using the available fallback renderer.

### Owner acceptance

1. Use each primary entity's settings after narrowing the workspace. Verify controls stay reachable, drag is intentional, and hidden and minimized entities are recoverable.
2. Set a shared graph interval, override just one graph, pan back through history, refresh and reset the overrides. Check the other workspace and chart indicators retain their settings.
3. Maximize, minimize, restore and hide individual Workspace 2 panels. Check that their normal geometry and both primary workspaces stay intact.
4. Save a named dashboard, workspace and chart layout. Change one working layout and try Save, Discard and Cancel. Verify scope and the named autosave preference.
5. Try sidebar changes, native 125% zoom, representative dense layouts and a previously saved calculator scenario. Review the measured performance against the release threshold.

## Increment 0 final owner acceptance corrections

14 December 2026 · `feature/platform-increment-0-ui` · HEAD `bdf8a64` · package `2.0.0`

The owner completed acceptance testing of WP-A through WP-J and limited this correction milestone to UAT-039–042. The owner verified dashboard saving and closed UAT-043. The initial and final Git reports each show 17 modified tracked paths and 31 untracked entries with directories grouped. The index stayed empty.

| Acceptance ID | Verification |
| --- | --- |
| UAT-039 | Both disclosures start closed and can open or close independently. Edge exercised the native summary with Space and checked the current Position and Size labels. |
| UAT-040 | Edge exercised valid directional movement and resizing, disabled boundary or minimum controls, and layout lock. The same check attempted an in-bounds resize that exceeded the available Workspace 2 capacity and confirmed the saved layout was identical afterward. Dark desktop and light narrow views were checked. |
| UAT-041 | Edge checked the Dashboard and Workspace saver labels, tooltips, active names and right alignment. Named layouts at both scopes saved and restored. The check included a 360 × 780 emulated mobile viewport and native 125% Edge zoom. |
| UAT-042 | Edge compared the outer grid highlight with the stored rectangle after a width change and a move. The Workspace 2 preview also reflected its resized panel. Both previews are read-only projections of the existing geometry. |
| UAT-043 | Owner-verified and closed. A named dashboard save and restore also passed the browser regression. The template persistence path was unchanged. |

The two focused tests first failed against the old geometry heading and saver text. Both passed after the correction. The full suite passed 111 tests across 11 suites, including all 60 calculator regression tests. The production build passed. The first Edge run did not activate the summary with its synthetic Enter event. After changing the harness to send a complete Space event, the native disclosure check passed. Visual review then caught the wrapped Dashboard saver alignment at narrow width, which was corrected and covered by a browser assertion.

The final production Edge check used a disposable profile and reported zero uncaught browser errors. It saved a calculator scenario before the workspace interactions, confirmed the stored record was identical afterward, changed the working quantity, and checked that loading the saved plan restored the original calculation. It also checked desktop and sidebar behaviour, native 125% zoom at a 1280 × 700 viewport, tablet emulation at 768 px and mobile emulation at 360 × 780. The measured scrollport at native zoom was 792 × 496 CSS pixels.

The preview-paint benchmark was outside the scope of this correction. The prior 33 ms shortfalls at 9 graphs and in two 27-graph repetitions remain open. The changes are ready for final independent review and release consideration. Physical-device testing and release approval remain outstanding.

Changed files are `src/platform/GridControls.tsx`, `Workspace.tsx`, `Templates.tsx`, `platform.css`, `tests/platform-dynamic-workspace.test.ts`, `tests/browser/workspace-smoke.mjs`, and the requirements register, workspace traceability matrix, verification report, engineering journal and project status.

## Increment 0 independent audit remediation

14 December 2026 · `feature/platform-increment-0-ui` · HEAD `bdf8a64` · package `2.0.0`

The Antigravity report returned Conditional Go. The full report was read before editing. Its findings and requirement mappings are in the [AUD-001–008 register](increments/increment-00-audit-remediation.md). A separate read-only coverage review checked the axis domain, captured geometry, storage and template boundaries. It prompted retaining the compatible-history guard for manual ranges, capturing the accepted state at gesture start, and trying minimum geometry for retained graphs when preferred sizes cause avoidable overflow.

### Corrected Grid benchmark

Windows 10.0.26200, Intel Core i5-10210U, eight logical processors, 8 GiB RAM, Node.js 22.19.0, local production Vite preview and headless Edge 159.0.0.0. Viewport 1440 × 850, device scale 1, native zoom 100%, open sidebar (220 CSS px), GPU disabled and no deliberate CPU throttling. Physical display refresh and system background load were not measured. Each repetition drives 54 pressed moves in each of two primary workspaces through alternating snapped east-edge resize candidates. Escape cancels each preview deliberately. The instrumentation measures changed candidate compute time, then matches preview commit marks and same-thread Paint events to estimate input-to-paint. The first Paint must start before the next preview commit. Reported percentiles use nearest rank. The measurements cover overlay paint, with zero directly resized charts during preview.

| Configured per workspace | Visible in Grid per workspace | Mounted per workspace | Actively resized during preview |
| ---: | ---: | ---: | ---: |
| 0 | 0 | 0 | 0 |
| 9 | 9 | 9 | 0 |
| 27 | 24 | 24 | 0 |
| 54 | 24 | 24 | 0 |

Geometry and Paint columns list p50 / p95 / p99 / maximum in milliseconds. Each of the 12 repetitions recorded 108 changed candidates, 108 matched paints, two completed pointer captures, zero unintended pointer cancellations and zero track-change cancellations. Every repetition met the provisional geometry p95 < 8 ms and preview-paint p95 < 33 ms targets.

| Configured per workspace | Repetition | Paint samples | Geometry latency (ms) | Preview paint latency (ms) |
| ---: | ---: | ---: | --- | --- |
| 0 | 1 | 108 | 0.30 / 0.60 / 1.60 / 2.50 | 20.65 / 28.37 / 33.33 / 36.07 |
| 0 | 2 | 108 | 0.30 / 0.50 / 0.60 / 1.00 | 20.97 / 26.37 / 28.32 / 28.37 |
| 0 | 3 | 108 | 0.20 / 0.60 / 0.90 / 0.90 | 20.29 / 26.54 / 27.46 / 27.69 |
| 9 | 1 | 108 | 0.30 / 0.60 / 1.00 / 1.30 | 18.13 / 25.20 / 26.60 / 27.33 |
| 9 | 2 | 108 | 0.30 / 0.50 / 0.70 / 0.80 | 19.36 / 27.45 / 67.03 / 90.89 |
| 9 | 3 | 108 | 0.20 / 0.50 / 0.60 / 0.70 | 19.12 / 26.27 / 29.32 / 30.67 |
| 27 | 1 | 108 | 0.20 / 0.50 / 1.00 / 1.10 | 15.06 / 24.38 / 25.94 / 35.75 |
| 27 | 2 | 108 | 0.20 / 0.40 / 0.50 / 0.60 | 16.87 / 24.93 / 25.78 / 32.79 |
| 27 | 3 | 108 | 0.30 / 0.60 / 0.80 / 0.90 | 17.02 / 32.38 / 71.44 / 78.94 |
| 54 | 1 | 108 | 0.20 / 0.90 / 1.50 / 1.50 | 16.43 / 26.13 / 32.61 / 36.34 |
| 54 | 2 | 108 | 0.20 / 0.70 / 1.10 / 1.10 | 15.95 / 27.43 / 37.87 / 47.19 |
| 54 | 3 | 108 | 0.20 / 0.40 / 0.40 / 0.40 | 15.17 / 25.74 / 30.26 / 31.16 |

The independent audit measured paint p95 of 26.66, 27.43, 24.10 and 25.65 ms and geometry p95 of 0.50, 0.50, 0.50 and 0.60 ms at 0, 9, 27 and 54 configured graphs. Each clean audit workload had one repetition with 108 observations. The earlier non-clean runs omitted `button: 'left'` from moved CDP events, lost pointer capture, and restarted the gesture every other move in the independent replay. Those figures are excluded from the clean results. The corrected run retains [per-move durations, matched trace timestamps, and pointer counters](verification-evidence/increment-00-audit/performance.json).

### Supplemental dense previews and committed canvas resizing

Each dense mode used one repetition with 54 configured, visible and mounted graphs per workspace, 108 matched observations, zero actively resized charts during preview and zero unintended interruptions. The eight committed resizes used one mounted chart whose canvas backing width alternated between 694 and 560 pixels. The latency starts at pointer release, measures the first draw on the resized backing canvas and then the first matched browser Paint. These are exploratory measurements of the commit and redraw path, which has no approved latency threshold in this milestone.

| Measurement | Observations | p50 (ms) | p95 (ms) | p99 (ms) | Maximum (ms) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Dense List geometry | 108 | 0.20 | 0.80 | 0.90 | 2.00 |
| Dense List preview paint | 108 | 20.73 | 30.54 | 31.99 | 32.51 |
| Dense Strip geometry | 108 | 0.30 | 0.50 | 0.80 | 1.20 |
| Dense Strip preview paint | 108 | 20.97 | 29.20 | 30.79 | 30.93 |
| Committed chart resize to canvas draw | 8 | 49.80 | 67.70 | 67.70 | 67.70 |
| Committed chart resize to paint | 8 | 79.93 | 103.39 | 103.39 | 103.39 |

For the small committed sample, nearest-rank p95 and p99 equal the maximum. See the [supplemental raw measurements](verification-evidence/increment-00-audit/performance-dense.json).

### Regression and acceptance evidence

- The [Red run](verification-evidence/increment-00-audit/red-tests.txt) failed 11 checks before implementation. Seven reproduced rejected or incompatible vertical records, two reproduced flow-to-Grid overflow, one reproduced lost same-tick geometry, and one reproduced stacked keyboard mutation of the stored layout. The independent audit supplied the original template and CDP reproductions. The corrected harness additionally exposed a native text selection from the smoke suite's locked-layout drag attempt. The smoke now clears that selection before testing an independent resize. The application's cancellation handling still runs.
- `npm.cmd test` passed 127 tests in 11 suites with no React `act(...)` warnings. All 60 calculator tests passed. `npm.cmd run build` passed and emitted the separately loaded chart bundle. The tested production entry bundle was `index-Cz-hfmpN.js` and the chart bundle was `FinancialChart-PjmZOJqc.js`.
- Full Edge smoke passed with zero uncaught errors. It exercised fitted desktop, sidebar collapse, native 125% zoom, tablet and mobile emulation, both themes, and UAT-039–043. It checked consistent geometry summaries, valid and rejected edits, feedback isolation, lock, the read-only preview, stacked keyboard behavior, and named dashboard and workspace save/restore. A saved calculator record remained byte-identical through those edits and loading it restored the exact recorded calculation outputs.
- The targeted Edge audit checked candle pixels and restored horizontal bounds in regular, logarithmic and percentage views, including recovery from stored null log bounds. A manual regular range round-tripped exactly. Two live charts at 1h and 4h matched the requested range within one 4h bar. Crosshairs applied at a shared timestamp and cleared at a missing timestamp. Workspace 1B received neither event from 1A. All 54 Strip items remained configured after wheel scrolling and keyboard and pointer reorder. See the [browser evidence](verification-evidence/increment-00-audit/audit-browser.json).
- The repeated [Edge lifecycle run](verification-evidence/increment-00-audit/lifecycle.json) completed ten cycles each of maximize/minimize/restore, chart modal expansion, List → Strip → Grid, and calculator-route exit and return. Grid returned to 48 charts and 96 subscriptions, List and Strip each mounted 108 charts and 216 subscriptions, and each route exit reached zero charts and subscriptions.

### Repository and change inventory

Git porcelain recorded 17 modified tracked paths and 31 grouped untracked entries at intake, then 17 and 33 at completion. The Git index was empty both times. HEAD and version are recorded above. `git diff --check` passed. Calculator tests and the domain, math, risk, component and scenario-storage source files have zero diff against `bdf8a64`.

- Application changes cover `Workspace.tsx`, `AssetWorkspace.tsx`, `workspaceState.ts`, `chartConfig.ts`, `charts/ChartCanvas.tsx`, `charts/viewport.ts` and `charts/FinancialChart.tsx`.
- Verification changes cover `platform-refinement.test.ts`, `platform-dynamic-workspace.test.ts`, `platform-app.test.ts`, `workspace-smoke.mjs`, `workspace-audit.mjs` and `workspace-profile.mjs`.
- Updated records include the defect register, requirements change register, traceability matrix, workspace test plan, verification report, engineering journal, project status, and the Increment 0 specification and Platform Architecture clarifications. Historical Word review copies and business strategy materials were preserved.

### Remaining acceptance gates

Recommend targeted independent re-verification of the eight corrections and owner approval of the documented regular-only manual vertical persistence. Physical touch devices, screen readers, and other browser engines remain outside the executed checks. The local static preview verifies client-side refresh. Cloudflare-hosted direct-route refresh belongs to the later preview deployment stage. The benchmark estimates browser-main-thread paint, and its p99 and maximum show occasional outliers even where p95 met the targets. Production release requires owner authorization after re-verification and acceptance of the remaining limitations.

## Increment 0 targeted independent re-verification

14 December 2026 · `feature/platform-increment-0-ui` · HEAD `bdf8a64` · package `2.0.0`

A targeted independent read-only re-verification assessed the AUD-001–008 remediation and returned **Go**, subject to explicit owner acceptance of remaining limitations and release approval. On 14 December 2026, the owner accepted all five limitations and verification conditions below and approved v3.0.0 Stage A, through hosted preview verification. Production integration requires separate Stage B approval.

### Evidence classification

- **Independently verified findings**:
  - **AUD-001–005** resolved via inspection of `src/platform/charts/viewport.ts`, `src/platform/charts/ChartCanvas.tsx`, `src/platform/Workspace.tsx`, `src/platform/AssetWorkspace.tsx`, `src/platform/charts/FinancialChart.tsx`, `src/platform/chartConfig.ts`, `src/platform/workspaceState.ts`, `tests/browser/workspace-smoke.mjs`, and `tests/browser/workspace-profile.mjs`.
  - **31/31 targeted independent tests passed** (`npx vitest run tests/platform-refinement.test.ts tests/platform-dynamic-workspace.test.ts`, 13 + 18 tests) with zero React `act(...)` warnings.
  - **Benchmark evidence verification**: Independent inspection of `docs/verification-evidence/increment-00-audit/performance.json` confirmed all 12 Grid repetitions (3× each at 0, 9, 27, 54 configured graphs) recorded **108 matched paints per repetition**, **zero unintended cancellations** (`lost: 0`, `cancel: 0`), **maximum geometry p95 of 0.90 ms** (target `< 8 ms`), and **maximum preview-paint p95 of 32.38 ms** (target `< 33 ms`).
- **Accepted implementation evidence** (reused without repeating full suites):
  - **127/127 implementation tests passed across 11 suites**, including all **60 calculator regressions**.
  - **Production build** (`tsc -b && vite build`) and **Edge verification** (`workspace-smoke.mjs`, `audit-browser.json`, 10-cycle `lifecycle.json`) passed with zero uncaught errors.
  - **AUD-006–008** resolutions and supplemental dense List/Strip (`30.54 ms` / `29.20 ms` p95) and exploratory committed chart-resize (`103.39 ms` max paint) measurements.

### Remaining limitations accepted by the owner

- Manual vertical viewport persistence is supported only in `regular` scale mode; `logarithmic` and `percentage` modes restore horizontal history with automatic vertical scaling.
- Physical touch devices, screen readers, and additional browser engines (Firefox, Safari) remain unverified.
- Cloudflare hosted direct-route verification remains a pre-production deployment check.
- Performance measurements represent headless Edge main-thread paint (`--disable-gpu`), not physical display latency.
- Committed chart-resize latency remains a monitoring metric with no Increment 0 threshold.

### v3.0.0 Stage A local release checks

On 14 December 2026, `npm test` passed 127 of 127 tests across 11 suites and `npm run build` passed on Windows with Node.js 22.19.0 and npm 10.9.3. The package manifest and both root version fields in the lockfile report `3.0.0`. Stage A reuses the independent re-verification and the recorded browser and benchmark evidence above. GitHub CI and hosted preview results will be recorded against the preview commit in the pull request.

## v3.0.0 Stage B production verification

14 December 2026 · Production source commit `5e906bcb9506584a76ff6ea8719b591ed7572ce4`.

- The owner approved Stage B and accepted all five [documented limitations and verification conditions](#remaining-limitations-accepted-by-the-owner). [PR #3](https://github.com/gurshaannandrajog/OptionPilot/pull/3) merged with the approved preview tree at `7bf0281522d6b6cc5bbbff19323b97c94b44b98e`.
- The local release check passed 127 tests in 11 suites and the build succeeded. Both [main CI](https://github.com/gurshaannandrajog/OptionPilot/actions/runs/49302580183) and [versioned release backup](https://github.com/gurshaannandrajog/OptionPilot/actions/runs/49302580445) passed. The annotated `v3.0.0` tag resolves to the production source commit, and the [GitHub Release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.0.0) is published.
- Cloudflare Pages succeeded for the production source commit. The [production URL](https://optionpilot-e2c.pages.dev/) served HTML and JavaScript matching the [release deployment](https://397596c7.optionpilot-e2c.pages.dev/).
- In a fresh headless Edge profile, Markets → Crypto → Bitcoin Overview worked at desktop size and in 360 px mobile emulation. Comprehensive Analysis, Futures, Options and Options Buying loaded directly and survived refresh.
- The calculator returned the four expected premium and P&L results for a synthetic scenario, recalculated after a quantity change, and restored the saved plan after refresh. Workspace section visibility and layout lock were configurable. A named layout survived refresh and restored its saved settings after an intervening edit.
- JavaScript, CSS, the lazy chart bundle and fonts loaded with zero browser runtime errors and zero failed asset responses. Existing browser storage was untouched. The 360 px check used emulation.
- The [v2.0.0 release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v2.0.0) remains available at `bdf8a642d7ff2e1faf4130df07543edbf9434785`. The [previous Cloudflare deployment](https://12ba5126.optionpilot-e2c.pages.dev/) still serves its v2.0.0 HTML and JavaScript.

Stage B passed. Increment 0 is released and complete.

## Documentation Milestone B consistency check

14 December 2026 · Documentation-only integration on branch `docs/milestone-b-integration` from `v3.0.0` (`5e906bcb9506584a76ff6ea8719b591ed7572ce4`).

- **Test/build exception (`AGENTS.md` §17)**: No application source, tests, dependencies, or package versions were modified; `npm test` and `npm run build` were not re-run.
- **Release-records integration**: Applied the seven uncommitted `v3.0.0` Stage B documentation updates from `OptionPilot-v3.0.0-release-records` while preserving that worktree and `main`.
- **Consistency and traceability**: Verified identifier uniqueness across `ADR-0001–0008` (with `0005–0008` Proposed), `CR-001–028`, and `CDF-01–12`; verified Markdown cross-references and `git diff --check` with zero whitespace/conflict errors. All unverified research leads and licensing/pricing assumptions remain explicitly marked unverified.

## Increment 1A Batch 1 verification

14 December 2026 · `feature/increment-01a-common-data-feed` at v3.0.0 baseline `5e906bcb9506584a76ff6ea8719b591ed7572ce4`. The owner approved OP-INC-01A v0.1, CR-027, ADR-0005–0008 and all six specification decisions. This check covers the authorized WP-A/WP-B scope. [Approved specification and planned RTM](increments/increment-01a-common-data-feed.md#5-requirements-and-traceability)

| Requirement | Check and observed evidence | Result |
| --- | --- | --- |
| CDF-01 / T01 | Venue, market, option expiry/strike/side, ETH/SOL/equity, macro and aggregate identity. Canonical parameter order, separate mark/index series, compatible units and ambiguous symbol rejection. | Pass |
| CDF-02 / T02 | Versioned contracts, funding decimals including `0.01% = 0.0001`, IV basis, seconds to milliseconds, UTC bounds and Monday anchoring. Null optional fields and zero values remain distinct. | Pass |
| CDF-03 / T03 | Access before payload decoding, source and policy identity, manual unverified status, denied public and expired access, and unknown publication retained as null. | Pass |
| CDF-04 / T04 | Invalid prices, impossible OHLC, nonfinite values, unsafe counts, invalid time/units, cyclic inputs and malformed siblings return structured rejections. Valid siblings persist. | Pass |
| CDF-05 / T05 | Native and recorded-format synthetic rows produce matching candle values with distinct provenance. Invalid decimal strings fail. The programmatic manual adapter preserves origin. | Pass |
| CDF-06 / T06 | Duplicates across different ingestion times, changed provisional observations, finalization, ordered corrections, conflicts, finality regression and retained-version capacity. Out-of-order revisions replay without overwriting the latest view. | Pass |
| CDF-07 / T07 | Half-open sorted ranges, deterministic event ties, latest query, explicit limit and coverage, empties, cancellation and immutable nested records. | Pass |
| CDF-08 / T08 | Missing 09:10 OI, eligible 09:05 at the maximum-age boundary, exclusion of 09:15, publication delays and later revisions, unknown availability, and freshness from the configured clock. | Pass |
| CDF-09 / T09 | Hand-calculated 5m, 15m and 1h OHLCV for both formats. Missing fields propagate null. Open, delayed and incomplete constituents, misaligned ranges, incompatible inputs, truncated reads and overflow are handled explicitly. | Pass |
| CDF-10–12 / T10–12 | Automated and browser baseline regressions, batch coverage review, full tests and build completed. Presentation integration, shared cache, integration verification and independent review remain Batch 2. | Baseline and batch portions verified |

The Windows preflight passed 127 tests in 11 files. With Node.js 22.19.0 and npm 10.9.3, the final suite passed **180 tests in 14 files**, including 53 added feed tests and all 60 calculator regressions. `npm.cmd run build` and the strict TypeScript check of the three added test files passed.

The existing headless Edge smoke passed after a sandboxed attempt could not start Edge. The smoke covered chart behavior and refresh, named workspace/dashboard restoration, desktop and emulated mobile reflow, saved calculator results and zero uncaught browser errors. It used a disposable profile and the local production build.

Selective test-first checks observed a cyclic unit throw during runtime validation and temporal failures involving ordered final corrections and a future slot included in historical coverage. The focused checks passed after correction, followed by the full regression run. A distinct self-review traced the approved criteria to the feed modules and checked runtime entry points, persistence and calculator paths against baseline. The evidence establishes technical verification with local synthetic fixtures.

## Increment 1A extended batch checkpoint

14 December 2026 · WP-C/WP-D implementation gate passed on Windows (Node.js 22.19.0). CDF-01–09 retain the Batch 1 evidence and pass the rerun. CDF-06–08 also cover result-cache eviction, source revision invalidation, rights expiry, strict cutoff isolation, unchanged retained history and truncation. The initial cache test failed on repeated query identity before the cache was wired.

| Requirement | Observed evidence |
| --- | --- |
| CDF-10 / T10 | One repository query for 31 identical presentation reads. All nine price histories, study and overlay fixtures go through the presentation feed. Demo and Empty remain isolated. Compatible intraday Bitcoin candles pass through a dedicated normalized dataset. |
| CDF-11 / T11 | 185 tests across 15 suites including all 60 calculator regressions. Local Edge passed standalone DMI, chart timeframe and refresh, named workspace and dashboard restore, desktop and 360px emulation, saved calculator results and zero uncaught browser errors. |
| CDF-12 / T12 | Production build and strict TypeScript passed. The contract, cache, provenance and execution evidence is recorded. Independent review is a separate owner gate. |

Approval allows 1B to proceed directly after this checkpoint. The transitional 1A plots preserve legacy display fixture behavior. The approved 1B scope replaces supported price and study inputs with coherent synthetic history.

## Increment 1A and 1B combined verification

15 December 2026 · Local working tree on `feature/increment-01a-common-data-feed`, based on v3.0.0 at `5e906bc`. [Approved 1A RTM](increments/increment-01a-common-data-feed.md#5-requirements-and-traceability) · [Approved 1B RTM](increments/increment-01b-technical-indicator-engine.md#5-requirements-traceability-and-test-plan)

### CDF regression coverage

CDF-01–09 retain the per-requirement Batch 1 results above and passed in the final suite. CDF-10 uses the shared presentation feed for normalized price and volume, calculated studies and fictional display fixtures, with the same Demo/Empty boundary. CDF-11 passed the full calculator and workspace regression suite and Edge smoke. CDF-12 implementation evidence and handoff are recorded here. Independent review is pending its separate authorization.

### IND requirements and actual evidence

| ID | Implementation and verification | Result |
| --- | --- | --- |
| IND-01 / I01 | `engine.ts` consumes an authorized CDF query without the UI. Independent tests exercise immutable inputs and reject mixed units, preliminary bars, duplicates, malformed versions and out-of-range observations. | Pass |
| IND-02 / I02 | All supplied SMA/EMA values and initial nulls pass. Tests cover default length 20, same-seed prefix invariance and recurrences. | Pass |
| IND-03 / I03 | All supplied RSI and MACD points pass, including independent EMA seeds and signal/histogram timing. Flat and monotone RSI and invalid MACD periods are covered. | Pass |
| IND-04 / I04 | All ATR, TR, +DI, −DI, DX and ADX vectors pass. Tests cover directional ties, declines, flat ranges and Wilder warm-up. | Pass |
| IND-05 / I05 | All Bollinger and Stochastic RSI vectors pass. Tests exercise population variance at a large price offset, zero denominators and restarting K/D smoothing. | Pass |
| IND-06 / I06 | Volume and anchored OBV vectors pass. Missing volume blocks volume-dependent results while price-only results remain available. Zero and missing are distinct. | Pass |
| IND-07 / I07 | Independent VWAP vector passes with tests for zero volume, missing input, incomplete anchor and UTC midnight reset. Daily and weekly requests are unavailable. | Pass |
| IND-08 / I08 | Results carry timing, seed, lineage, source quality and rights. Tests check revision cutoffs, gap reset, unknown publication in strict reads, manual origin and rights expiry. | Pass |
| IND-09 / I09 | Repository and engine tests exercise identity, capacity, revision and parameter invalidation. Calculated projection reuse is independent of chart style, viewport and chart instance. | Pass |
| IND-10 / I10 | All nine price timeframes share their own source with price-based studies. Tests check coherent minute rollups, matching price/volume inputs, default studies and unsupported daily/weekly VWAP. Edge displays calculated panes, standalone DMI and overlays, and verifies Demo/Empty isolation. | Pass |
| IND-11 / I11 | Existing calculator, layout and chart regressions pass. Edge verified saved SMA parameters across refresh, named layout restore, independent graph timeframe, calculator saved plan, resize and 360px reflow. | Pass |
| IND-12 / I12 | AES v0.1 and its independent fixture retained. Registry mappings, interfaces, limitations and evidence documented. Owner-authorized independent review remains pending. | Implementation gate passed |

### Executed checks

- `npm.cmd test` passed **208 tests in 16 files**, including the 127 v3.0.0 regressions and all 60 calculator tests. The final production build and strict TypeScript checks passed, including a separate check of the five feed and indicator test files. Windows, Node.js 22.19.0, npm 10.9.3.
- The independent numerical fixture SHA-256 is `441e46b45581a6bbeef026890e539a47b4e1d12015146eac59eeab4969f1ac83`, matching the supplied file. Every supplied expected point was checked using AES tolerance and exact nulls. The runtime eligibility audit first observed a failing unauthorized-range/schema case, then verified rejection after the guard was added.
- The final headless Edge smoke used a disposable profile and the local production build. It passed desktop layout, calculated overlays, standalone DMI, saved parameters and layouts, direct reload, chart interaction, saved calculator results, 360px emulation and Demo/Empty switching. It reported zero external page requests and zero uncaught browser errors.
- A local Node/Vite SSR probe issued 31 equivalent 1h price and MACD request pairs per sample. Across five samples, one shared service made **2** repository reads (display and calculation purposes) versus **62** across isolated services. Median elapsed times were approximately 77 ms shared and 999 ms isolated. The probe compared identical data and parameters, included cold service setup, and overlapped the test suite. These are local measurements of reuse, with browser rendering outside the probe.

### Handoff and limitations

This evidence establishes technical verification against AES v0.1. Independent financial review, vendor parity, commercial data rights and production workloads remain separate gates. Data remains synthetic. VWAP is an intraday candle approximation and OBV depends on its declared source anchor. The presentation distinguishes computed synthetic studies from fictional display fixtures. Session calendars, exact monetary arithmetic and trading strategy validation remain future work.

## v3.1.0 Stage A

On 15 December 2026 the owner accepted Increments 1A and 1B, the documented limitations, and the combined independent **Go** recommendation. The owner reported **81/81 targeted tests** and **4/4 independent probes**, and accepted deferral of both low-priority findings. The implementation evidence above remains the accepted baseline. Stage A targets a PR preview. [Owner decision and deferrals](REQUIREMENTS_CHANGE_REGISTER.md#v310-independent-review-deferrals)

The v3.1.0 candidate passed 208/208 tests in 16 suites, strict TypeScript for the application and five feed/indicator test files, and the production build on Windows with Node.js 22.19.0. The manifest and both root lockfile version fields match `3.1.0`. GitHub `main` and the dereferenced `v3.0.0` tag resolved to `5e906bc` at preflight.

## v3.1.0 Stage B production verification

On 15 December 2026 (IST), the owner authorized Stage B and [PR #4](https://github.com/gurshaannandrajog/OptionPilot/pull/4) merged into `main` at `2673d7d3ba783d1ed3c24857562ee9788bc06520`. Its tree matches the approved preview head `da8c1ad1e7730d3f07eadab96246b0d8d4e88373` exactly.

- [Main CI](https://github.com/gurshaannandrajog/OptionPilot/actions/runs/49370989805), [Cloudflare production](https://cbf95699.optionpilot-e2c.pages.dev) and the [automatic release workflow](https://github.com/gurshaannandrajog/OptionPilot/actions/runs/49370991285) passed. The annotated `v3.1.0` tag resolves to the merge, and the [GitHub Release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.1.0) is published.
- [Production](https://optionpilot-e2c.pages.dev/) matches the approved preview for HTML and the main JavaScript, CSS and chart bundle. Isolated Edge passed navigation, direct route refresh, source inspection, Demo/Empty, calculated and standalone studies, indicator settings and named layout restore, and calculator saved-plan checks. Desktop and 360 px emulation passed with zero uncaught errors and zero external page requests.
- [v3.0.0 release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.0.0) at `5e906bc` and its [rollback deployment](https://397596c7.optionpilot-e2c.pages.dev/) remain available.

Increments 1A and 1B are released and closed. Owner-accepted deferrals AUD-009 and AUD-010 remain in the register.

Local production build and the serial test rerun passed (208/208 tests). An earlier concurrent test run hit two 5-second UI test timeouts. The first disposable Edge instance failed to start, and a standalone retry completed production smoke successfully.

[PR closeout evidence](https://github.com/gurshaannandrajog/OptionPilot/pull/4#issuecomment-7711077836)

## Increment 1C local verification

OP-INC-01C v0.2, UX-01–20 and WP-A–T are implemented on `feature/increment-01c-design-system`, based on v3.1.0 at `2673d7d3ba783d1ed3c24857562ee9788bc06520`. The attached specification is byte-identical in the repository. The owner approval, CR-030–049 reconciliation, and imported v3.1.0 closeout records are linked from the [change register](REQUIREMENTS_CHANGE_REGISTER.md#increment-1c-owner-approval). Both release-records worktrees remain available.

| Gate | Result | Observed evidence |
| --- | --- | --- |
| 1 · Workspace and visual foundation | Pass | Canonical Grid projection, wider focus, lock and restoration, List/Strip/Table round trips, Workspace 2 focus, unit-aware Table sorting and independent Analytical Terminal configuration. Legacy layouts, saved chart settings and the released default layout passed regression checks. |
| 2 · Settings and personalization | Pass | Direct and repeated route search, keyboard focus, preserving the active workspace, root startup, new-chart preference, four locale and script checks, Royal and Classic appearance, 85–125% app scaling, density, motion and in-place chart sizing. |
| 3 · Local product infrastructure | Pass | Legacy preference migration, corrupt and forward-version handling, real local notifications, raster avatar save/reload, previewed import, rejection and cancellation, scoped resets, exact and grouped display formatting. AUD-009 uses the shared indicator format. AUD-010 remains deferred. |
| 4 · Website completeness | Pass | Responsive footer variants and focus suppression. Public route and source review for About, Roadmap, Methodology and Academy. Localized Academy and account preview headings, guest navigation and absence of credential fields. Future server identity, administration and billing boundaries are documented. |
| 5 · Combined regression verification | Pass | 220/220 automated tests in 18 files, strict TypeScript and production build. Serial Edge runs on the same production build completed the released regressions and added acceptance scenarios. Final UI evidence follows below. |

### Executed checks

- `npm.cmd test` completed 220 tests, including the calculator, Common Data Feed and indicator regressions. `node node_modules/typescript/bin/tsc -b --pretty false` and `npm.cmd run build` passed. Vite reported a 729.92 kB minified entry chunk, 213.14 kB gzip, above its 500 kB warning threshold.
- Edge used disposable profiles on the local production preview. Checks covered desktop and 360 px emulation, native 125% zoom, chart sizing and attribution, calculator save/reload, legacy dashboard restoration, Demo/Empty, indicator panes and overlays, local Settings and unchanged calculator records across preference resets. The completed runs observed zero uncaught browser errors and zero external page requests.
- The initial focus assertion expected the released black title strip. Subsequent browser work corrected terminal replacement confirmation and repeated Settings anchor focus. The visual pass exposed the compound `KCr` notation, which a targeted test reproduced before the fix. The final serial suite and Edge verified grouped crores and exact USD inspection. The final released-regression stage passed before its test harness tried to serialize a confirmation dialog. A DOM-presence check fixed the harness, and the focused acceptance stage passed on the same build.
- Automated locale verification covers 975 unique message keys and interpolation parameters. A source scan found matching entries for the literal translation calls it inspected. Edge loaded the actual script font faces and rendered Settings, Academy and sign-in for English, Hindi, Marathi and Punjabi Gurmukhi. Human linguistic review and terminology validation remain pending.

### Visual evidence

- Released reference views. [Desktop](verification-evidence/increment-01c/before-desktop.png) · [360 px](verification-evidence/increment-01c/before-narrow.png)
- Increment 1C workspace views. [Maximized canonical grid](verification-evidence/increment-01c/after-focused-grid.png) · [Analytical Terminal and grouped crores](verification-evidence/increment-01c/after-terminal.png)
- Increment 1C settings and website views. [Appearance](verification-evidence/increment-01c/after-settings.png) · [Punjabi Settings at 360 px](verification-evidence/increment-01c/after-settings-punjabi.png) · [Registration preview](verification-evidence/increment-01c/after-register.png)

### Decisions and verification limits

- Classic remains the initial palette. Plus Jakarta Sans is the default heading face and Inter serves dense analytical labels. Royal presets offer Bodoni Moda for headings that follow the preset. Explicit font selections remain independent. Local font attribution is included for [Inter](../public/licenses/inter-ofl.txt), [Plus Jakarta Sans](../public/licenses/plus-jakarta-sans-ofl.txt), [Bodoni Moda](../public/licenses/bodoni-moda-ofl.txt), [Noto Sans Devanagari](../public/licenses/noto-sans-devanagari-ofl.txt) and [Noto Sans Gurmukhi](../public/licenses/noto-sans-gurmukhi-ofl.txt). The primary WOFF2 script assets are about 120 kB for Devanagari and 34 kB for Gurmukhi.
- The terminal uses the released three-by-three outer workspace and existing chart types. Workspace 2 displays available information metadata, with planned analytics labelled. Existing layouts and scenarios load in 1C. The v3.1.0 reader predates the Table presentation value, so a future source rollback must account for Table-enabled browser records and copies.
- Currency preference can add a USD view of eligible calculator results using the entered scenario FX rate. Source readings retain their units. Display time and number settings apply at the rendering boundary. The calculation engines, UTC aggregation, provenance and calculator input data keep their released contracts.
- The Academy contains English drafts and separately labelled planned topics. Sign-in and registration are design previews with a functional guest path. Identity, administrator access, billing and usage enforcement remain future architecture. Physical touch, non-Edge browsers, screen-reader behavior and professional translation quality are outside the executed evidence.
- Ready for targeted independent review of geometry, storage, localization and display formatting, then owner acceptance. After separate release authorization, the proposed release path is a version bump, a pull request and a tagged GitHub Release with v3.1.0 retained as the rollback baseline. [Full requirements trace](increments/increment-01c-traceability.md)

### Increment 1C independent review remediation

On 15 December 2026, targeted independent review identified `AUD-011–016` (`Conditional Go`). Local remediation addressed `AUD-011–013` and `AUD-015–016` without bundle splitting, version bumps, authentication implementation, or financial formula changes, and retained `AUD-014` non-destructive rollback behavior ([change register](REQUIREMENTS_CHANGE_REGISTER.md#increment-1c-independent-review-findings-and-remediation)):

- **Red–Green regression (`tests/increment-01c-preferences.test.ts`, `tests/increment-01c-chart-lifecycle.test.ts`, `tests/increment-01c-remediation.test.ts`):** Initial Red runs reproduced `AUD-011`, `AUD-012` (including `getItem` read-failure writes, recovery consistency when a corrupt record changes to `{"version":2}` before backup/replacement, and typed storage outcomes), and `AUD-015`. On the `v3.2.0` Stage A release candidate, the full sequential Vitest suite (`npm test -- --maxWorkers=1`) passed **234/234 tests across 20 files** in `60.82s`.
- **TypeScript and build:** `npx tsc --noEmit` and `npm run build` passed on `3.2.0` in `1.57s` (`dist/assets/index-CR4VTJEk.js`: `746.44 kB` minified / `216.45 kB` gzip; `FinancialChart-DJw5VaQ1.js`: `198.61 kB` / `64.42 kB` gzip; `index-X3TMaux6.css`: `62.11 kB` / `15.04 kB` gzip).
- **Full workspace & targeted Edge probes on `3.2.0` `dist/`:**
  - `node tests/browser/workspace-smoke.mjs` passed all **14 stages** in `24s` (desktop measured layout, drag/swap/resize, chart plotting & viewport persistence, native Edge 125% zoom, light/dark themes, 360 px tablet/mobile reflow, saved calculator results, Demo/Empty isolation, Analytical Terminal & Table mode, four-script Settings, Academy & guest previews, 0 uncaught browser errors, 0 unexpected external requests).
  - `AUD-012`: Malformed `optionpilot.platform.preferences` preserved `{bad-json`, logged `settings-read` (not `settings-storage`), displayed inline `/settings/data` recovery guidance, and saved `.recovery` on explicit reset. Oversized future-version (`{"version":2,...}` > 32 KB) and oversized unclassifiable (`{broken...` > 32 KB) records displayed distinct localized notices, disabled Reset preferences, and preserved raw records across edits and recovery attempts; `getItem` exceptions logged `settings-unavailable` with zero preference writes attempted; recovery consistency (`savePreferencesResult`) aborts safely before backup or replacement if the active record changes or storage reads/backups fail. Residual limitation: `localStorage` lacks a transactional read-modify-write primitive, so atomic cross-tab compare-and-swap cannot be guaranteed.
  - `AUD-011` & `AUD-016`: Confirmed Hindi localization of sidebar toggle, topbar asset breadcrumb, empty 1B button, chart canvas/zoom labels, `Convert to chart`, `Width`/`Height`/`Current` labels, grid preview label, and `डेमो` vs `प्रदर्शन` disambiguation.
  - `AUD-013` & `AUD-015`: Verified `0` chart remounts (`initialMounts: 1`, `optionpilot:chart-disposed: 0`, identical `<canvas>` identity) across `light -> dark` and `dark -> light` transitions as well as `professional` + `high` contrast + custom colors + `125%` global scale (`12.75px` `.op-chart-meta`); verified distinct `Export preferences` (`#setting-export`) and `Export theme` (`#setting-export-theme`) Settings search navigation and focus in `en` and `hi` (and across all 4 locales in Vitest).
- **Rollback limitation (`AUD-014`):** Released `v3.1.0` (`2673d7d3`) validates `grid.presentation` against `['grid', 'list', 'strip']` and rejects `'table'`. If code is rolled back to `v3.1.0`, `table`-enabled dashboards (`optionpilot.platform.dashboard.last.v2:*`) enter non-destructive `blocked` mode (session-only edits, raw v2 preserved, `:recovery:<uuid>` backup created if the user explicitly saves recovery), and `table`-enabled named templates are skipped with their raw JSON preserved.
- **Independent Go & Stage A acceptance:** Independent technical review confirmed **Go** across `AUD-011–016`, including final `AUD-012` confirmation (3 focused tests passed, notification and stale-record recovery defects corrected, residual non-transactional `localStorage` concurrency documented). On 16 December 2026 the owner recorded desktop acceptance and authorized **v3.2.0 Stage A** only, retaining `AUD-010`, `CR-050–054`, bundle optimization, native-speaker financial terminology validation, physical-touch/screen-reader/broader-browser checks, owner physical-mobile acceptance on the hosted preview, and planned online account capabilities as deferred/open.

## v3.2.0 Stage B production verification

On 16 December 2026 (IST), following owner acceptance of the hosted preview (`https://21e14a1e.optionpilot-e2c.pages.dev`) and documented limitations, the owner authorized Stage B and [PR #5](https://github.com/gurshaannandrajog/OptionPilot/pull/5) merged into `main` at `05081a686c04d61a39ec1ee67a415de62c90acc7`. Its tree (`89e0bd5121ca1fb259daba73077eea13e315ac51`) matches the approved preview candidate `04c4f66c3f34aaad128f2c91bae15f60cd17a2b3` exactly.

The workflow, asset and browser results below are historical evidence from the release closeout. OP-DEVEX-WP01-01 verified local Git identity and reconciled the documentation with that record.

- [Main CI](https://github.com/gurshaannandrajog/OptionPilot/actions/runs/49627456563), [Cloudflare production](https://d3c6da3d.optionpilot-e2c.pages.dev) and the [automatic release workflow](https://github.com/gurshaannandrajog/OptionPilot/actions/runs/49627456655) passed. The annotated `v3.2.0` tag (`86e1eb23080d3a77812f3f6073cd5333cbe66519`) resolves to `05081a686c04d61a39ec1ee67a415de62c90acc7`, and the [GitHub Release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.2.0) is published.
- [Production](https://optionpilot-e2c.pages.dev/) matches the approved preview (`https://21e14a1e.optionpilot-e2c.pages.dev`) for HTML (`544` bytes) and bundle assets with identical SHA-256 digests (`/assets/index-CR4VTJEk.js`: `746,448` bytes, `6f1d8a435c4fdc1ac06a32d72b4e7f500e4a2e6d7d75b85f9c047b4da3bd1bd9`; `/assets/index-X3TMaux6.css`: `62,118` bytes, `1e4774be7c4650bc450a61c2609c5d0311dedf501b4c430cefaf0bcde08d0b5c`; lazy-loaded `/assets/FinancialChart-DJw5VaQ1.js`: `198,611` bytes, `f61ae43e1f0805af390e894db374e72441a58cfc3eff6d2ef52d13f3a5e9a14b`; HTTP `200` on both). Isolated Edge passed desktop navigation and `360×780` mobile-emulated navigation (`innerWidth: 360`, `scrollWidth: 360`, `clientWidth: 360`), direct route refresh, Bitcoin workspace & chart rendering, maximization/restoration, Analytical Terminal & Table mode, Settings & `hi`/`en` localization, `Demo`/`Empty` modes, Calculator, Academy, guest account previews, footer, `0` uncaught browser errors, and `0` unexpected external requests.
- [v3.1.0 release](https://github.com/gurshaannandrajog/OptionPilot/releases/tag/v3.1.0) at `2673d7d3ba783d1ed3c24857562ee9788bc06520` (`be1ec608dfd8139556c3b9b01fc8e387f6ab9bbc`) and its [rollback deployment](https://cbf95699.optionpilot-e2c.pages.dev) remain preserved. Non-destructive `table`-layout rollback behavior (`AUD-014`) and `localStorage` concurrency/recovery guidance apply.

Increment 1C (`OP-INC-01C` v0.2) is released and closed (`AUD-011–016` resolved, including the accepted `AUD-014` rollback limitation). `AUD-010`, `CR-050–054`, bundle optimization and planned online account capabilities remain deferred. Native-speaker financial terminology validation, physical-touch, screen-reader and broader-browser verification, and owner physical-mobile acceptance remain open. [Accepted limitations and deferred requirements](REQUIREMENTS_CHANGE_REGISTER.md#increment-1c-stage-a-acceptance-and-deferred-next-batch-requirements)
