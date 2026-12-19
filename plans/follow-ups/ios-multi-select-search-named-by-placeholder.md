# iOS names the multi-select search by its placeholder

- **Severity:** Low. **Likelihood:** Common. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, review round 1, outside the scope.
- **Location:** `src/dropdown/ComboboxMultiSelect.tsx:202-206` (`accessibilityLabel` and `aria-labelledby` of the search `TextField`); `src/dropdown/comboboxMultiSelectTypes.ts:17-22` (the doc of `accessibilityLabel`, which states the caller's duty); `src/dropdown/comboboxes.md` (the paragraph on `accessibilityLabel`); `src/input/Input.tsx:139-143` and `src/switch/Switch.tsx:39`, `:129` (the same naming).
- **Reason:** The naming is older than the branch that found it, and that branch changed only the structure of the box.

- **Background:** `ComboboxMultiSelect` names its search input from the visible `label` through `aria-labelledby`, unless the caller passes `accessibilityLabel`. React Native honours `aria-labelledby` on Android only (`node_modules/react-native/Libraries/Components/TextInput/TextInput.js:727-730`, `:770`). `comboboxMultiSelectTypes.ts:17-22` and `src/dropdown/comboboxes.md` tell callers to pass `accessibilityLabel` where it is not honoured, such as iOS. `Input` names its field the same way, and `Switch` accepts `aria-labelledby` alone as its name. `docs/protocol/shared-ui-overlays.md:41-43` requires the field label in selector names, so that repeated selectors stay distinguishable.
- **Problem:** On iOS, without `accessibilityLabel`, VoiceOver names the search input by its placeholder, by default "Search to add...". Two multi-selects on one screen then have the same name. `tests/unit/nativeComboboxMultiSelect.test.ts` shows it: the field of a multi-select labelled "Owners" reads as "Search to add...". Nobody ran it on a device.
- **Screenshot:** None taken. The problem shows only on an iOS device, and nobody ran one.
- **Impact if no action:** A VoiceOver user cannot tell which field a search input belongs to, unless the caller remembered `accessibilityLabel`.
- **Root question:** How does VoiceOver on iOS name a field after its visible label?
- **Options:**
  - **A.** In `ComboboxMultiSelect` on native, default the search input's `accessibilityLabel` to the visible `label` when the caller gives none, and keep `aria-labelledby` on web. Update the doc of `accessibilityLabel` and the tests that find the field by "Search to add..." (`tests/unit/nativeComboboxMultiSelect.test.ts` and `tests/unit/nativeSheetAccessibility.test.ts`). Cost: `Input` and `Switch` keep the gap. Effort: Small.
  - **B.** Keep the caller's duty, and warn in development through `src/devWarn.ts` when a native field has a `label` but no `accessibilityLabel`. Cost: each caller still has to act. Effort: Small.
  - **C.** Give the native fields one shared rule: a helper that `ComboboxMultiSelect`, `Input`, and `Switch` use to name a field from its visible label on iOS. Cost: three components and their tests change. Effort: Medium.
- **Left out:** dropping `aria-labelledby`: it names the input from the visible label on web and Android.
- **Wider fix:** C. It removes the case for each labelled native field, not only this one.
- **Previous examples:** `src/input/Input.tsx:139-143` and `src/switch/Switch.tsx:129` name their fields through `aria-labelledby` in the same way.
- **Related:** `plans/follow-ups/translucent-option-mark-color-on-active-row.md` also edits `src/dropdown/comboboxMultiSelectTypes.ts` and `src/dropdown/comboboxes.md`. The causes differ, but the two changes can conflict in those files.
- **Recommendation:** C. One rule names every labelled native field. A is the smaller fix for this control alone.
- **Action:** fix after merge, apply C, because the naming is older than the branch, and the rule reaches components outside its diff.
