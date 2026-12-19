# The Table contract allows controls in pressable rows

- **Severity:** Medium. **Effort:** Small. **Confidence:** Medium. **Harder later:** Yes.
- **Kind:** Outside the scope.
- **Added:** 2026-12-16, from the branch `calummoore/native-focus-glow`, the check of review finding 3, a problem outside the scope.
- **Location:** `docs/protocol/shared-ui-data-views.md:101-103` (the Table contract), `docs/protocol/shared-ui-data-views.md:77-79` (the List rule), `src/table/Table.tsx:6-9` (the file comment, which allows buttons in a cell), `src/table/Table.tsx:186-206` and `:286-330` (`PressableTableRow`), `src/table/README.md`.
- **Reason:** The contract line is the same on `origin/main`, and a change of it is a requirement change for the user.

- **Terms:**
  - **Pressable row:** the row that `Table` renders as `PressableTableRow` when the table has an `onRowPress`. The whole row is one button.
- **Background:** The Table contract says that a cell can hold "plain text, tags, buttons, or any node". It does not say what happens in a table with `onRowPress`, where each row is a button. The List contract forbids the same nesting: "do not nest it inside a full-row `List.onItemPress` target", and it gives `ListItem.onPress` for a row that keeps a trailing control as a sibling target.
- **Problem:** A table with `onRowPress` and a button or an input in a cell puts one control inside another. On native, the row takes the focus events of the inner control, as `plans/follow-ups/native-outline-lights-the-ancestor-row.md` says. On web, an element with the `button` role treats its content as presentational, so a screen reader can skip the inner control.
- **Impact if no action:** Apps can build rows that show two focus marks on native and hide a control from a screen reader on web, and the contract allows it.
- **Root question:** How does a table row stay one press target while a cell holds its own control?
- **Options:**
  - **A.** Forbid a control in a cell of a pressable row in the Table contract, as the List contract does. Say so in `src/table/README.md` and in the file comment at `src/table/Table.tsx:6-9`. `src/table/Table.tsx` has 373 lines, over the 300-line cap of the TypeScript rules. Option D of `plans/follow-ups/code-comments-name-one-web-renderer.md` holds the open question whether a comment edit in such a file needs a split first. Effort: Small.
  - **B.** Allow it, and require the row to ignore the press and the focus of an inner control. Say in the contract how a screen reader reaches the inner control. Cost: the web needs a row that is not a `button` element, for example a row with a separate press target. The code change in `src/table/Table.tsx` needs a split of the file first. Effort: Medium.
  - **C.** Add a row press target that is one cell, such as a title link, in place of the whole row, as `ListItem.onPress` does for a list row. The other cells then hold controls as siblings. The code change in `src/table/Table.tsx` needs a split of the file first. Effort: Medium.
- **Left out:** Change nothing: the contract then allows a layout that breaks focus on native and the accessible names on web.
- **Wider fix:** C. Rows with controls then have a supported form, so no app needs to nest.
- **Previous examples:** The List contract at `docs/protocol/shared-ui-data-views.md:77-79` already forbids the nesting for list rows.
- **Related:**
  - `plans/follow-ups/native-outline-lights-the-ancestor-row.md`: its fix stops the second focus mark on native whatever this item decides.
  - `plans/follow-ups/legacy-control-size-comments.md`: it also waits for the split of `src/table/Table.tsx` before it changes a comment there.
  - `plans/follow-ups/code-comments-name-one-web-renderer.md`: its option D decides whether a comment edit in a file over 300 lines needs a split first, which option A here meets.
- **Recommendation:** A. It matches the List rule at a small cost, and C can follow when an app needs controls in a pressable row.
- **Action:** decide after merge, because each option changes a requirement of the Table contract, so the user must choose.
