# Native combobox results ignore outside presses

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, the checks of review round 1, findings 3 and 4.
- **Location:** `src/dropdown/ComboboxPopover.tsx:39` (its escape layer), `:43-55` (the absolute results surface), `:70-76` (the surface view); `src/dropdown/ComboboxMultiSelect.tsx:209-217` (the search field's `onBlur`); `docs/protocol/shared-ui-overlays.md:58-65` (the native rules of the chip multi-select).
- **Reason:** `origin/main` has the same behaviour, and the branch that found it changed only how the results close on the escape gesture and how they open again.

- **Terms:**
  - **VoiceOver escape gesture:** the iOS screen-reader gesture that dismisses a view, a Z drawn with two fingers.
- **Background:** `ComboboxMultiSelect` draws its results in `ComboboxPopover`. On web, `ComboboxPopover.web.tsx` closes them on a press outside them and on Escape (`src/dropdown/useDropdownDismiss.ts:56-79`). Tab does not close them on web either. The native build draws the results under the field as an absolute view. Since the branch that added this item, it closes them through the VoiceOver escape gesture, and typing or a press on the field opens them again. The search field's `onBlur` does not close them, and a press on a row only toggles its value (`src/dropdown/useComboboxMultiSelectState.ts:95-108`).
- **Problem:** On native, a press outside the open results does not close them, and they stay open when the search field loses focus. A render probe showed this: open the results, call the field's `onBlur`, and the result rows still show.
- **Screenshot:** None taken. The problem shows only on a native device, and nobody ran one.
- **Impact if no action:** The open results can cover the fields below the control while the user works elsewhere on the screen.
- **Root question:** When do the native results close, other than through the escape gesture?
- **Options:**
  - **A.** Close the native results when the search field loses focus, unless the press that took focus was on a result row, so that toggling rows keeps them open. Cost: the frames' scroll views set no `keyboardShouldPersistTaps`, so the first tap on a row while the keyboard shows blurs the field and does not reach the row (`src/sheet/BottomSheetShell.tsx` and the centered scroll view of `src/modal/WebModalFrame.tsx`). A must set it, and keep the refocus after a blur within 250 ms of `autoFocus` (`ComboboxMultiSelect.tsx:209-217`). Effort: Medium.
  - **B.** Draw a transparent press catcher behind the open results, inside the nearest dialog or screen, that closes them. Cost: it must not take the presses of the field or the rows, and it adds a layer of views. Effort: Medium.
  - **C.** Draw the results in a transparent `Modal` with a scrim, as the native `DropdownPortal` does for menus (`src/dropdown/DropdownPortal.tsx:18-21`, `:84-88`). Cost: the search field stays outside that modal, so the user can no longer type while the results show. Effort: Medium.
  - **D.** Keep them open until the escape gesture closes them, and document it in `docs/protocol/shared-ui-overlays.md`. Cost: the results keep covering the fields below. Effort: Small.
- **Left out:** a document listener as on web: native has no document.
- **Wider fix:** A. It closes the results for touch and keyboard alike.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/web-combobox-typing-does-not-reopen-results.md`: both items set when the results of the same search field open and close, on one platform each.
  - `plans/follow-ups/native-dropdown-hides-its-rows-from-voiceover.md`: option C here copies the `Modal` and the scrim of `DropdownPortal`, which hide the rows and the scrim from VoiceOver until that item is fixed.
  - `plans/follow-ups/native-anchored-overlays-ignore-escape-gesture.md`: option C here adds one more native overlay `Modal`, which would need the escape gesture that that item gives the others.
- **Recommendation:** A. A press elsewhere on the screen then also closes the results, through the blur of the field.
- **Action:** fix after merge, apply A, because the behaviour is older than the branch, and the fix needs its own press handling.
