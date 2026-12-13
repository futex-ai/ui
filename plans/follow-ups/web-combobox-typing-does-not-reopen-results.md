# Web typing does not reopen closed results

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, the check of review round 1, finding 4.
- **Location:** `src/dropdown/ComboboxMultiSelectBox.web.tsx:39-41` (`comboboxFieldProps`, which returns only `onChangeText`), `:1-7` (its doc comment); `src/dropdown/useComboboxNavigation.ts:66-82` (the keys that open the results); `docs/protocol/shared-ui-overlays.md:63-65`; `src/dropdown/README.md` (the Key Code entry of the box files).
- **Reason:** The protocol line that the branch added limits typing-to-open to native, and making the web do it changes web behaviour, which needs the user.

- **Background:** `ComboboxMultiSelect` opens its results when the search field takes focus. On web, Escape closes them while the field keeps focus, and `useComboboxNavigation` opens them again on ArrowDown, ArrowUp, or Enter. The branch that added this item made typing in the field and a press on it open them again on native (`comboboxFieldProps` in `src/dropdown/ComboboxMultiSelectBox.tsx:59-70`), and kept the web unchanged. `AGENTS.md` asks, under Review focus, that a `.web` file and its native sibling keep the same behaviour.
- **Problem:** On web, after Escape, typing in the search field filters the query but does not open the results, so the user types without seeing matches. `ComboboxMultiSelectBox.web.tsx:39-41` gives the field only the query.
- **Screenshot:** None taken. On the Storybook story `dropdown-examples--input-backed-combobox`, the results stay closed while the user types after Escape.
- **Impact if no action:** A keyboard user must know to press ArrowDown or Enter after Escape, and web and native differ.
- **Root question:** How do web results open again when the user types after Escape?
- **Options:**
  - **A.** Make the web `comboboxFieldProps` open the results on each change of the query, as the native build does. Change `docs/protocol/shared-ui-overlays.md:63-65` to cover both platforms, update the doc comment of `ComboboxMultiSelectBox.web.tsx` and `src/dropdown/README.md`, and add a case to `tests/browser/dropdown-search.spec.ts` (the input-backed combobox story at `:75-95`). Cost: a web behaviour change that a story snapshot or a consumer test may notice. Effort: Small.
  - **B.** Keep the web as it is, and record the platform difference as a decision in `docs/protocol/shared-ui-overlays.md`. Cost: the parity gap stays. Effort: Small.
- **Left out:** opening on any key press: Tab and Shift would open the results while the user leaves the field.
- **Wider fix:** A. One open action on both platforms.
- **Previous examples:** None found.
- **Related:** `plans/follow-ups/native-combobox-results-ignore-outside-press.md`: both items set when the results of the same search field open and close, on one platform each.
- **Recommendation:** A. An editable combobox usually shows its matches while the user types, and it restores parity.
- **Action:** decide after merge, because option A changes web behaviour and a protocol line that the user has not reviewed.
