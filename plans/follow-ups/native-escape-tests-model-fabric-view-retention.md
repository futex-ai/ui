# Native escape tests miss flattened handler views

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-12-13, from branch `calummoore/native-sheets-reachable`, review round 1, finding 2: the blocked wider fix of a fixed finding.
- **Location:** `tests/unit/native/nativeRender.ts:190-201` (`escapeHandlerFor`), `:204-211` (`escapeFrom`); `docs/development.md` (the section "Native render tests", which says what `escapeFrom()` proves).
- **Reason:** Each option adds a test for a class of defects, which only the user can approve.

- **Terms:**
  - **Fabric:** React Native's renderer. It removes a view that only lays out its children, or mounts it as a leaf with its children beside it.
  - **VoiceOver escape gesture:** the iOS gesture, a Z drawn with two fingers, that iOS offers to the focused view and then to each view above it. React Native runs the `onAccessibilityEscape` of the first view that has one.
- **Background:** Two native render tests, `tests/unit/nativeSheetAccessibility.test.ts` and `tests/unit/nativeComboboxMultiSelect.test.ts`, perform the escape gesture with `escapeFrom`. It climbs the React host tree to the first view with `onAccessibilityEscape`. On a device, iOS climbs only the views that Fabric mounts as containers. `node_modules/react-native/ReactCommon/react/renderer/components/view/ViewShadowNode.cpp:50-68` lists the props that keep a container, such as `collapsable={false}`, `accessible`, `nativeID`, an opacity below 1, a transform, a `zIndex` with a position, `accessibilityViewIsModal`, `accessibilityElementsHidden`, and pointer and responder handlers; `:89-93` adds a parent's `collapsableChildren={false}`. A view kept only for `testID`, a background, or a border mounts as a leaf with its children lifted beside it (`node_modules/react-native/ReactCommon/react/renderer/mounting/internal/sliceChildShadowNodeViewPairs.cpp:114-124`). `onAccessibilityEscape` keeps no view. The branch that added this item puts each handler on a view from `escapeGestureProps` in `src/escapeGesture.ts`, which always sets `collapsable: false`, and its tests assert that prop on each handler's view.
- **Problem:** A later handler on a view that Fabric flattens passes `escapeFrom` in Node but never receives the gesture on a device, unless its author also asserts the kept view.
- **Screenshot:** None: the problem is in a test helper.
- **Impact if no action:** The helper prevents the defect for code that uses it. Code that adds a raw `onAccessibilityEscape` can ship a dead escape path with green tests.
- **Root question:** How do the native escape tests catch a handler that iOS can never reach?
- **Options:**
  - **A.** Make `escapeHandlerFor` skip a view that Fabric does not keep as a container, with a model of the full list of `ViewShadowNode.cpp:50-68` and `:89-93` for host `View`s, and treat `ScrollView`, `TextInput`, `Text`, and `Modal` as containers. Update `docs/development.md`. Cost: the model must follow React Native upgrades. Effort: Small.
  - **B.** Add a unit test that scans `src` for `onAccessibilityEscape` outside `src/escapeGesture.ts`, as `tests/unit/noAccentBar.test.ts` scans for a banned pattern. Cost: it reads source text, not behaviour. Effort: Small.
  - **C.** Keep the helper and the per-test assertions of `collapsable`. Cost: a raw handler with its own test can still pass. Effort: Small.
- **Left out:** a type that forbids a raw handler: native files type-check against React Native's own `ViewProps`, which includes `onAccessibilityEscape`, so the seam types in `src/primitives/types/accessibility.ts` cannot forbid it on native.
- **Wider fix:** A. It fails every native escape test whose handler view Fabric removes, whatever prop causes it. No structural fix exists beyond the helper, as **Left out** says.
- **Previous examples:** Commit `0bc2f7c`, the first version of the branch that added this item, put the sheet's handler on a view with only a flex style, and the multi-select's handler on a view with only layout props. Its tests passed.
- **Related:** `plans/follow-ups/add-eslint.md`: a lint rule against a raw handler would wait for that item.
- **Recommendation:** A. It moves the device rule into the test helper once.
- **Action:** decide after merge, because each option that catches the class adds a test for it, which needs the user's approval.
