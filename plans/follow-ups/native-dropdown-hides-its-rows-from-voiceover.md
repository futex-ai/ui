# Native dropdown hides its rows from VoiceOver

- **Severity:** High. **Likelihood:** Common. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, review round 2, outside the scope.
- **Location:** `src/dropdown/DropdownPortal.tsx:84-110` (the native surface `Pressable` around the rows, and the "Close dropdown" scrim), `src/dropdown/dropdownPortalModel.ts:63-72` (the surface style).
- **Reason:** The branch that found it did not change `DropdownPortal.tsx`, which is the same on `origin/main`.

- **Terms:**
  - **Accessibility element:** a view that a screen reader treats as one item. VoiceOver does not enter it, so it reads none of the controls inside.
- **Background:** On native, `DropdownSelector`, `DropdownMenu`, `Popover` (`src/popover/Popover.tsx:153`), the clipped-text reveal of `DataGrid` (`src/data-grid/DataGridClippedText.tsx:73`), and the other anchored dropdowns draw their content through `DropdownPortal`, inside a transparent `Modal`. Its surface is a `Pressable` with `accessibilityViewIsModal`, around the content. A React Native `Pressable` is accessible unless it gets `accessible={false}` (`node_modules/react-native/Libraries/Components/Pressable/Pressable.js:252`). Behind the surface, a `Pressable` named "Close dropdown", with no role, closes the menu on a tap. The native bottom sheet had the same defect: its package made the view around the content one accessibility element, until the branch that added this item turned that off.
- **Problem:** On iOS, VoiceOver reads the dropdown surface as one item, so a VoiceOver user cannot reach or choose a row. The surface's `accessibilityViewIsModal` also hides the "Close dropdown" scrim beside it. A render of the native build over the stand-ins in `tests/unit/native/` listed the surface as one item and no row, and nobody ran a device.
- **Screenshot:** None taken. The problem shows only on an iOS device, and nobody ran one.
- **Impact if no action:** A VoiceOver user cannot use a native anchored dropdown: they can neither choose a row nor close the menu.
- **Root question:** How does VoiceOver reach the rows of a native anchored dropdown, and a way to close it?
- **Options:**
  - **A.** Give the surface `Pressable` `accessible={false}` and `focusable={false}`, so VoiceOver enters it, and move `accessibilityViewIsModal` to the layer view that holds the scrim and the surface. Give the scrim `accessibilityRole="button"` and `onAccessibilityTap`, as `SheetBackdropButton` in `src/sheet/SheetScreenReaderParts.tsx` does, so a VoiceOver double tap does not tap the middle of the screen, where the surface can be. Add a new native render test, `tests/unit/nativeDropdownAccessibility.test.ts`: open a `DropdownSelector` over the stand-ins of `tests/unit/native/`, and expect each row and the scrim button as items. Cost: a VoiceOver check on a device is still needed. Effort: Small.
  - **B.** Make the surface a plain `View`, keep its hover handlers on an inner `Pressable` with `accessible={false}`, and make the same scrim and `accessibilityViewIsModal` changes as A. The surface stays a native view because of its background, border, and `zIndex`, so a tap on it still stays on it. Cost: one more view around the content. Effort: Small.
- **Left out:** drawing every anchored dropdown as a sheet on native: `docs/protocol/shared-ui-overlays.md` requires the anchored placement.
- **Wider fix:** A. Its native render test fails when a later change hides the rows again. The test helper `accessibilityElements` in `tests/unit/native/nativeRender.ts` ignores `accessibilityViewIsModal`. So the test finds a hidden scrim only with the rule of `plans/follow-ups/native-render-tests-skip-device-delivery-rules.md`.
- **Previous examples:** The view around the content of every native bottom sheet in `src/sheet/BottomSheetShell.tsx`, until the branch that added this item.
- **Related:**
  - `plans/follow-ups/native-anchored-overlays-ignore-escape-gesture.md`: both items change the native `DropdownPortal`, so one change can cover both.
  - `plans/follow-ups/native-calendar-backdrop-has-no-button-role.md`: the same cause and the same fix in the calendar date sheet.
  - `plans/follow-ups/native-render-tests-skip-device-delivery-rules.md`: its `accessibilityViewIsModal` rule lets a test find the hidden scrim.
  - `plans/follow-ups/native-combobox-results-ignore-outside-press.md`: its option C copies the `Modal` and the scrim of `DropdownPortal`, so it would copy this defect too.
- **Recommendation:** A. It keeps the touch behaviour and lets VoiceOver reach each row and the close target.
- **Action:** fix after merge, apply A, because the defect is older than the branch, and the fix needs its own device check.
