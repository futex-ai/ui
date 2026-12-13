# Refused native sheet close leaves an empty modal

- **Severity:** Medium. **Likelihood:** Rare. **Effort:** Medium. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, review round 1, finding 1, which its check moved outside the scope.
- **Location:** `src/sheet/BottomSheetShell.tsx:114-118` (`requestDismiss`), `:172` (`index={0}`), `:174` (the `onClose` that it gives gorhom's `BottomSheet`); `src/sheet/Sheet.tsx:47` (`close`), `:64` (the header dismiss control), `:73` (the render-prop `close`); `src/modal/WebModalFrame.tsx:85-97` (`requestClose`, which closes the sheet at `:91`), `:131` (the `bottom-sheet` placement).
- **Reason:** `origin/main` closed every native sheet this way before that branch, no current caller refuses a close, and the better fix changes when `onClose` runs, which needs the user.

- **Terms:**
  - **gorhom:** `@gorhom/bottom-sheet` 5.2.14, the package that draws Firna's native bottom sheet and its drag gesture.
  - **Refused close:** a caller whose `onClose` keeps `open` (or `visible`) true, for example a guard that first asks "Discard your changes?".
  - **VoiceOver escape gesture:** the iOS screen-reader gesture that dismisses a view, a Z drawn with two fingers.
- **Background:** Every native Firna bottom sheet renders in `BottomSheetShell`: `Sheet`, the `bottom-sheet` placement of `WebModalFrame`, the menu sheets of `InlineMenu` and `ResponsiveMenu`, and the sheet of `ResponsivePopover`. A backdrop tap, Android Back, the header close control, the screen-reader backdrop button, and the VoiceOver escape gesture call gorhom's animated `close()`. A pan-down moves the sheet down through gorhom's own gesture handler (`node_modules/@gorhom/bottom-sheet/src/hooks/useGestureEventsHandlersDefault.tsx:412-416`). gorhom calls `onClose` only after the sheet has left the screen, and it moves the sheet back up only when its `index` prop changes. On web, and in the native centered dialog, `onClose` is a request: the frame stays open until the caller sets `visible` to false.
- **Problem:** When the caller's `onClose` keeps `open` true, the native sheet stays off the screen while its transparent `Modal` stays open. The modal blocks the page beneath it, and the user cannot reach the sheet. In `node_modules/@gorhom/bottom-sheet/src/components/bottomSheet/BottomSheet.tsx`, `:560-561` runs `onClose` after the close animation, `:1789` animates only on an `index` change, and `:610` ends a second animation to the closed position early, so a second `close()` runs no `onClose`.
- **Screenshot:** None taken. The problem shows only on a native device, and nobody ran one.
- **Impact if no action:** A caller cannot guard a native sheet close, for example with a dirty-form guard: the guard runs, and the user is left with a blocked screen. No current caller in the Bookfolio app does this: its guarded forms use a plain React Native `Modal` (`ts/app/src/components/formModal/FormModalSurface.tsx` in `futex-ai/accounting`).
- **Root question:** How does a native bottom sheet stay usable when its caller refuses to close it?
- **Options:**
  - **A.** Keep the callback timing and bring a refused sheet back. In gorhom's `onClose` at `BottomSheetShell.tsx:174`, set a state of the shell. In an effect, call `snapToIndex(0)` on the sheet when `open` is still true after that render. A caller that refuses by doing nothing then still gets the sheet back. Add a refusing caller to `tests/unit/nativeSheetAccessibility.test.ts`, with a `snapToIndex` that the gorhom stand-in in `tests/unit/native/gorhomBottomSheet.tsx` records. Cost: a caller that closes later, after an async step, sees the sheet come back first. The pan-down still animates before the guard runs. Effort: Medium.
  - **B.** Add an optional pre-dismiss check, such as `onCloseRequest` that returns whether to close. Each route that calls `close()` asks it first. Cost: a new public prop and a second callback to explain. The pan-down needs gorhom's `onAnimate` to ask before it moves. Effort: Large.
  - **C.** Make the native sheet a controlled request, as on web: each close route calls `onClose` first, and the shell animates the sheet down only when `open` turns false. Cost: it changes when `onClose` runs for every native caller, a breaking change of the lifecycle. `AGENTS.md` accepts breaking changes that improve correctness, and release-please needs a `!` commit for it. The pan-down needs the same question as in B. Effort: Large.
- **Left out:** calling the caller's `onClose` a second time: it cannot bring the sheet back.
- **Wider fix:** C. It gives the sheet's visibility one owner on both platforms.
- **Previous examples:** None found.
- **Related:**
  - `plans/follow-ups/android-back-closes-dialog-over-open-results.md`: both items change the native close routes in `BottomSheetShell.tsx` and `WebModalFrame.tsx`. That item's impact depends on a caller guard, which meets this defect on a native sheet.
  - `plans/follow-ups/native-anchored-overlays-ignore-escape-gesture.md`: its option C builds one native overlay host, which would own the close routes that this item changes.
- **Recommendation:** C. It removes the refused-close case for every route and matches web. A is the smaller fix when the callback timing must stay.
- **Action:** decide after merge, because A and C have real trade-offs, and C is a breaking change of when `onClose` runs.
