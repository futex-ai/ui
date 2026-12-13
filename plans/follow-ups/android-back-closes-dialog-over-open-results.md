# Android Back closes a dialog over open results

- **Severity:** Medium. **Likelihood:** Common. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, the check of review round 1, finding 3.
- **Location:** `src/sheet/BottomSheetShell.tsx:145` (`onRequestClose` of the sheet's `Modal`), `src/modal/WebModalFrame.tsx:151` (`onRequestClose` of the centered `Modal`).
- **Reason:** `origin/main` routes Android Back this way, and the branch that found it changed only the screen-reader close routes: the VoiceOver escape gesture and the backdrop button.

- **Terms:**
  - **Escape-layer stack:** the stack in `src/escapeLayer.ts`. Each open overlay pushes a layer, and `dispatchEscape()` closes the most recently opened one.
  - **VoiceOver escape gesture:** the iOS screen-reader gesture that dismisses a view, a Z drawn with two fingers.
- **Background:** On native, each Firna dialog and bottom sheet, and the open results of `ComboboxPopover` (which `ComboboxMultiSelect` draws), push a layer on the escape-layer stack. The VoiceOver escape gesture of a dialog calls `dispatchEscape()`, so open results close before the dialog, as Escape does on web. Android Back reaches the dialog's React Native `Modal` as `onRequestClose`, which calls the dialog's own close: `requestDismiss` in the sheet shell, and `requestClose("escape")` in the centered frame.
- **Problem:** With a multi-select's results open in a dialog or sheet, Android Back closes the dialog, not the results. A caller that keeps the dialog open after `onClose` still shows the results. A render probe showed this for both frames: render a dialog with a `ComboboxMultiSelect` over the stand-ins of `tests/unit/native/`, focus the search field, and call `onRequestClose` of the open `Modal`. The caller's `onClose` ran once, and the result rows still showed.
- **Screenshot:** None taken. The problem shows only on an Android device, and nobody ran one.
- **Impact if no action:** An Android user who presses Back to leave the results closes the form instead, unless the caller guards the close.
- **Root question:** Which overlay does Android Back close while an overlay is open inside a native dialog?
- **Options:**
  - **A.** Make `onRequestClose` of both native frames call `dispatchEscape()`, as their escape-gesture handlers do. Add a case to `tests/unit/nativeSheetAccessibility.test.ts`. Update the docs that state today's Back behaviour: `src/sheet/README.md` (the Accessibility section), the doc comment of `src/sheet/BottomSheetShell.tsx`, and `src/modal/README.md` (Responsibilities). Cost: Back then needs a second press to close the dialog while results are open. Effort: Small.
  - **B.** Keep Back as a close of the dialog, and record the platform difference in `docs/protocol/web-overlays.md`. Cost: Back and the escape gesture close different overlays. Effort: Small.
- **Left out:** a Back handler in each overlay: React Native gives Android Back only to the top `Modal`, so an inline overlay never receives it.
- **Wider fix:** A. One stack then serves Escape, the escape gesture, and Back.
- **Previous examples:** Commit `0bc2f7c` on the branch that added this item first sent the VoiceOver escape gesture straight to the sheet's close, with the same order problem. Its fix routed the gesture through the stack.
- **Related:**
  - `plans/follow-ups/refused-native-sheet-close-leaves-empty-modal.md`: both items change the native close routes in the same files, and this item's impact depends on a caller guard, which meets that defect on a native sheet.
  - `plans/follow-ups/native-anchored-overlays-ignore-escape-gesture.md`: its option C builds one native overlay host, which would own the Back route that this item changes.
- **Recommendation:** A. It gives Back the order of Escape on web and of the escape gesture on iOS.
- **Action:** fix after merge, apply A, because the order is older than the branch, and the fix belongs with the other native close routes.
