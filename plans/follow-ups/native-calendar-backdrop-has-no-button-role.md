# Native calendar backdrop has no button role

- **Severity:** Low. **Likelihood:** Common. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, the check of review round 2 on the context menu's backdrop name.
- **Location:** `src/date/DatePickerOverlay.tsx:57-66` (the backdrop `Pressable` and the sheet `View` with `accessibilityViewIsModal`), `:94` (the backdrop's dim colour).
- **Reason:** The branch that found it named the backdrop of the wheel date sheet and did not change the calendar sheet.

- **Background:** The native date picker draws its calendar variant in its own bottom sheet (`CalendarSheet` in `src/date/DatePickerOverlay.tsx`). Its dimmed area is a `Pressable` named `Close {label}`, or "Close date picker", with no role, which closes the picker. The sheet `View` beside it sets `accessibilityViewIsModal`. The wheel variant draws through `WebModalFrame`, whose native bottom sheet makes the dimmed area a button with that name and `onAccessibilityTap`.
- **Problem:** On iOS, VoiceOver skips the calendar backdrop, because the sheet beside it sets `accessibilityViewIsModal`. On Android, TalkBack reaches it as a named item that does not say that it is a button. This was read at the code; nobody ran it on a device.
- **Screenshot:** None taken. The problem shows only on a native device, and nobody ran one.
- **Impact if no action:** The calendar date sheet has no screen-reader close in its dimmed area, unlike the wheel sheet. Its Cancel button still closes it.
- **Root question:** How does the calendar date sheet's dimmed area work as a close button for screen readers?
- **Options:**
  - **A.** Move `accessibilityViewIsModal` to a view that holds the backdrop and the sheet, and draw the backdrop with `SheetBackdropButton` from `src/sheet/SheetScreenReaderParts.tsx`. Cost: that button draws no dim colour, so the dim colour needs a view or a prop of its own, and the comment of that file ("Only `BottomSheetShell` uses them") changes. Add a native render case to `tests/unit/nativeMenuSheetAccessibility.test.ts`. Effort: Medium.
  - **B.** Draw the calendar variant through `WebModalFrame` with `placement="bottom-sheet"`, as the wheel variant does. Cost: the calendar's compact sheet layout changes. Effort: Medium.
- **Left out:** adding only `accessibilityRole="button"`: VoiceOver would still skip the backdrop, and a double tap would tap the middle of the screen.
- **Wider fix:** B. One native sheet frame then draws every date sheet.
- **Previous examples:** The native bottom sheet's backdrop, which the branch that added this item replaced with `SheetBackdropButton`.
- **Related:**
  - `plans/follow-ups/native-anchored-overlays-ignore-escape-gesture.md`: its options also change the calendar date sheet.
  - `plans/follow-ups/native-dropdown-hides-its-rows-from-voiceover.md`: the same cause in the native dropdown's scrim.
  - `plans/follow-ups/native-render-tests-skip-device-delivery-rules.md`: its `accessibilityViewIsModal` rule lets a test show the skipped backdrop.
- **Recommendation:** B. The calendar sheet then gets the backdrop button and the escape gesture of the shared frame.
- **Action:** fix after merge, apply B, because the calendar sheet is outside the branch's diff.
