# Web `focused` counts the focus of inner controls

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-12-16, from the branch `calummoore/native-focus-glow`, the check of review finding 3, a problem outside the scope.
- **Location:** `src/focusRing.ts:249-263` (`onFocus` of `useFocusRing`), `src/focusRing.ts:238-248` (`clearFocus`), `src/focusRingWebTarget.ts:9-11` (`FocusEventLike`) and `webFocusTarget`, `src/focusRing.ts:97-106` (the `indicator` option doc, which advises callers to gate a decoration on `focused`), `src/primitives/dom/Pressable.tsx:131-149` (the focus filter of the web `Pressable`).
- **Reason:** The web hook behaves the same on `origin/main`, and the branch that found it changes only the native focus mark.

- **Terms:**
  - **`useFocusRing`:** the hook at `src/focusRing.ts:166` that tracks the focus of a control and gives it its focus mark. It returns `focused`, true while the control has focus, and `focusVisible`, true while that focus is a visible keyboard focus.
  - **`self` host:** a control whose own element is the focus target, the default `target` of the hook. A `descendant` host, such as an input frame, paints for a focused child on purpose.
- **Background:**
  - On web, React's `onFocus` and `onBlur` bubble: they use the DOM `focusin` and `focusout` events. A `self` host that spreads the hook's `onFocus` on a plain view therefore gets a call also when a control inside it takes focus.
  - The hook reads `event.currentTarget`, the host, so `focusVisible` stays false for such a call, because the host does not match `:focus-visible`. But it sets `focused` to true. The web glow comes from CSS on the marked host, so no glow shows.
  - Both web `Pressable` builds pass only the host's own focus and blur events to their `onFocus` and `onBlur`: `src/primitives/dom/Pressable.tsx:131-149` and `node_modules/react-native-web/dist/exports/Pressable/index.js:86-101`. So a pressable button or table row does not count the focus of a control inside it.
  - Library `self` hosts that spread the hook's handlers on a view that is not a `Pressable` include `TimelineRuler` (`src/timeline/TimelineRuler.tsx:182`), `Scrubber` (`src/video-editor/Scrubber.tsx:177`), the link hosts (`src/link/LinkButton.tsx:203` and `src/list/LinkListItem.tsx:63`), and the props of `useDragSelectableTarget` (`src/drag-select/DragSelectableContext.tsx:196`). The drag-select target gives its caller `focusVisible` as `focused`, so its caller sees no change.
- **Problem:** A `self` host that is a plain view reports `focused` while a control inside it has focus. An app host that spreads the hook's `onFocus` and `onBlur` on a view, holds a button, and colors a border from `focused`, as the hook doc advises, lights that border for the focus of the button.
- **Impact if no action:** A custom `self` host with a border that follows `focused` shows an active border for focus that it does not own. No library host shows it today.
- **Root question:** Does `focused` of a `self` host count the focus of a control inside it, and is the answer the same for every host on web and native?
- **Options:**
  - **A.** On web, ignore a focus or blur event of a `self` host whose `target` is not its `currentTarget`, as the web `Pressable` does. Keep the current behaviour for `descendant` and `parent` targets. Add `target` to `FocusEventLike`, and add a web unit case with a view host that holds a button. `src/focusRing.ts` has 297 lines, and the TypeScript rules cap a file at 300, so A can need a split of the file. Effort: Small.
  - **B.** Keep `focused` as it is on web, and say in the hook doc that a `self` host that is not a `Pressable` counts the focus of an inner control. Effort: Small.
- **Left out:** A third distinct approach is not real: the hook either counts the focus of an inner control or does not.
- **Wider fix:** None. The hook is the one place that sets `focused` for every control.
- **Previous examples:**
  - The web `Pressable` of the DOM backend has ignored the focus and blur of a child since commit `cfd68e3`.
  - Commit `27db857` made a `descendant` host paint only for its marked focus target, so that a clear button no longer lit the field around it.
- **Related:** `plans/follow-ups/native-outline-lights-the-ancestor-row.md`: the native form of the same question. Its option B gives native `Pressable` hosts the rule of the web `Pressable`. Choose A here with its option B, so that `focused` has one meaning for every host on both platforms.
- **Recommendation:** A. `focused` then means the same for every `self` host: the host itself has focus, as the web `Pressable` already does.
- **Action:** fix after merge, apply A, because it is a Rare product bug of Low severity, and such a bug can wait until after the merge.
