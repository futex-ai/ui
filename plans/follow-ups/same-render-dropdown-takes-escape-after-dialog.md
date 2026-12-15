# Same-render dropdown takes Escape after its dialog

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, the check of review round 2 on the native escape order.
- **Location:** `src/modal/WebModalFrame.web.tsx:108-126` (the dialog's escape layer, made inside its effect), `:139-142` (a closed frame renders nothing), `src/dropdown/useDropdownDismiss.ts:51-85` (the dropdown's escape layer), `src/escapeLayer.ts` (`pushEscapeLayer` and the `parent` of a layer).
- **Reason:** The defect is on `origin/main` too. The branch that found it added the `parent` of a layer for the native frames only, so the web order did not change.

- **Terms:**
  - **Escape-layer stack:** the stack in `src/escapeLayer.ts`. Each open overlay pushes a layer, and Escape closes the most recently pushed one.
- **Background:** On web, a dialog and each dropdown or combobox popover push an escape layer in an effect while they are open. React runs the effects of children first, so a dropdown that opens in the same render as its dialog pushes its layer first. `EscapeLayer` has an optional `parent`: a layer goes below each open layer that opened inside it. The native frames pass it through `EscapeLayerParent` in `src/escapeGesture.ts`; the web callers do not. `docs/protocol/web-overlays.md` requires that a dropdown or popover opened above a dialog receives Escape before that dialog.
- **Problem:** On web, when a dialog and a dropdown inside it open in one render, the first Escape closes the dialog, which unmounts the dropdown with it, instead of the dropdown alone. When the caller refuses the close, nothing closes. This was read at the code; no browser test ran.
- **Screenshot:** None taken. Nobody ran the case in a browser.
- **Impact if no action:** A dialog that opens with a menu already open closes on the first Escape, against the protocol.
- **Root question:** How does web Escape close a dropdown before its dialog when both open in one render?
- **Options:**
  - **A.** Make the web dialog's layer when the frame renders, as `useEscapeLayer` in `src/escapeGesture.ts` does, and give the dropdown and popover layers that layer as `parent` through a context that `WebModalFrame.web.tsx` provides. Add a case to `tests/browser/modal-stack.spec.ts`. Cost: the rich-text slash menu (`src/rich-text/useSlashMenu.web.ts:262`) and the drag select (`src/drag-select/dragSelectableSessionDom.ts:127`) also push web layers and need the same parent. Effort: Small.
  - **B.** Keep the order, and record the exception in `docs/protocol/web-overlays.md`. Cost: the protocol then allows a dialog to take Escape before its dropdown in one case. Effort: Small.
- **Left out:** opening the dropdown one render later: callers control when a dropdown opens.
- **Wider fix:** A. A dropdown layer then goes above its dialog's layer, in whatever order the effects run. The slash menu and the drag select need the same parent, as A says.
- **Previous examples:** The native frames had the same order defect until the branch that added this item gave layers a parent.
- **Related:** `plans/follow-ups/native-anchored-overlays-ignore-escape-gesture.md`: its overlays also need the parent rule and the same `src/escapeLayer.ts`.
- **Recommendation:** A. It reuses the parent rule that native already has.
- **Action:** fix after merge, apply A, because it is a web change outside the branch, and nobody ran the case yet.
