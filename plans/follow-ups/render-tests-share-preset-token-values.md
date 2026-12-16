# Color tests compare tokens that share a value

- **Severity:** Low. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-12-16, from the branch `calummoore/combobox-option-mark-vanishes-on-active-mopl`, the wider fix of review finding 7.
- **Location:** `tests/unit/native/distinctTokenTheme.ts` (the fixture); `tests/browser/storybook.spec.ts:11` and `:21`, `tests/browser/dropdown-menu.spec.ts:89-182`, `tests/browser/button-states.spec.ts:51-63`, `tests/browser/avatar.spec.ts:77` (browser specs that check a token color as a literal value under a shipped preset).
- **Reason:** The fix reaches browser specs and stories outside the dropdown unit tests of the branch that found it, so it waits for a branch of its own.

- **Terms:**
  - **Theme token:** a named color of `SharedUiColors` in `src/theme.tsx`, such as `onSolid`, `surface`, `bg`, `primary`, or `ink`. The type has 23 color tokens.
  - **Shipped preset:** a theme that the package exports, such as `defaultSharedUiTheme`, `darkSharedUiTheme`, `junoSharedUiTheme`, or `junoDarkSharedUiTheme`.
  - **Token swap:** a bug where code uses the wrong token, for example `surface` where it should use `onSolid`.
  - **Color test:** a unit render test or a browser spec that checks which token a component draws with by comparing a rendered color with a value.
- **Background:** The shipped presets share values. `onSolid` equals `surface` (`#ffffff`) in `defaultSharedUiTheme`, and equals `bg` (`#141613`) in `darkSharedUiTheme`; `tests/unit/darkTheme.test.ts:73` enforces the dark equality. A color test under such a preset cannot tell the two tokens apart. The two dropdown unit tests that compare token colors (`tests/unit/nativeDropdownRowSlot.test.ts`, `tests/unit/nativeComboboxMultiSelect.test.ts`) now render with `distinctTokenColors` from `tests/unit/native/distinctTokenTheme.ts`, which gives 13 tokens their own values. Before that change, a swap of `onSolid` for `surface` passed both files. No other unit test compares token colors today.
- **Problem:** The browser specs above check colors as literal values in stories that render a shipped preset. `tests/browser/storybook.spec.ts:21` checks `onSolid` as `rgb(20, 22, 19)`, which is also `bg` in the dark preset. `tests/browser/dropdown-menu.spec.ts` checks the inverted subtext as `rgb(255, 255, 255)`, which is also `surface` in the light preset. A swap between those tokens passes these specs.
- **Impact if no action:** A token swap between tokens that share a preset value can pass the tests and ship a wrong color in the preset where the values differ, for example a light-only swap that shows only in a dark theme.
- **Root question:** How can each color test fail when a component draws with any token other than the one it should use?
- **Options:**
  - **A.** Add a story theme with distinct token values, built from `distinctTokenColors` widened to all 23 tokens of `SharedUiColors` and moved to a fixture that unit tests and stories can both import. Switch the listed browser specs to a story that renders it, and check the fixture values. Cost: new story variants and baselines in the snapshot sweep, or an opt-out entry in `tests/browser/snapshotOptOuts.ts`. Effort: Medium.
  - **B.** Keep the specs on the presets, and add to each a second check under a preset where the two tokens differ, such as the light preset for `onSolid` against `bg`. Cost: each spec renders twice, and a new shared value in a future preset can hide a swap again. Effort: Small.
  - **C.** Change nothing now, and move a test to distinct values when a review finds a swap that it misses. Cost: the blind spot stays until a defect shows it. Effort: Small.
- **Left out:** A unit check that every token of the fixture has a distinct value is a guard for the class, which needs the user's approval, so it is not an option here.
- **Wider fix:** A. One theme with distinct values removes the shared values from every color test that uses it.
- **Previous examples:** `plans/dark-mode.md` records the `onSolid` and `surface` overlap and earlier `surface` substitutions in dropdowns. Finding 7 of the branch above found the same blind spot in the dropdown unit tests.
- **Related:** `plans/follow-ups/render-callbacks-share-one-argument.md` adds a color case to `tests/unit/nativeDropdownRowSlot.test.ts`, which uses the fixture. `plans/follow-ups/translucent-option-mark-color-on-active-row.md` adds a mark color case to `tests/unit/nativeComboboxMultiSelect.test.ts`, which depends on the `surface` and `onSolid` tokens.
- **Recommendation:** A. A theme with distinct values makes each color check able to fail, in unit tests and in browser specs.
- **Action:** fix after merge, apply A, because the change reaches browser specs and stories outside the files of the branch that found it.
