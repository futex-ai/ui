/**
 * The state that a dropdown row hands to a `leading`/`right` render function:
 * the row's content color and whether the row is inverted. It renders the
 * native build of `DropdownList` over the stand-ins in `./native/`.
 */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { createElement } from "react";

import type {
  DropdownHighlightVariant,
  DropdownRowSlotState,
} from "../../src/dropdown/DropdownList";

import {
  cleanupNative,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";

resolveNativeStandIns();
const { DropdownList } = await import("../../src/dropdown/DropdownList");
const { defaultSharedUiTheme } = await import("../../src/theme");

afterEach(cleanupNative);

const colors = defaultSharedUiTheme.colors;

/** The last slot state that each row's leading and trailing slots received. */
async function slotStates(variant: DropdownHighlightVariant) {
  const states = new Map<string, DropdownRowSlotState>();
  const row = (id: string, selected: boolean) => ({
    id,
    label: id,
    leading: (state: DropdownRowSlotState) => {
      states.set(`${id} leading`, state);
      return null;
    },
    right: (state: DropdownRowSlotState) => {
      states.set(`${id} right`, state);
      return null;
    },
    selected,
    type: "item" as const,
  });
  await renderNative(
    createElement(DropdownList, {
      activeId: "active",
      entries: [
        row("active", false),
        row("selected", true),
        row("rest", false),
      ],
      highlightVariant: variant,
      maxHeight: 400,
      onClose: () => undefined,
    }),
  );
  return Object.fromEntries(states);
}

test("the solid active row hands its slots the onSolid color and the inversion", async () => {
  const inverted = { color: colors.onSolid, inverted: true };
  const selected = { color: colors.primaryDeep, inverted: false };
  const rest = { color: colors.ink, inverted: false };

  assert.deepEqual(await slotStates("solid"), {
    "active leading": inverted,
    "active right": inverted,
    "rest leading": rest,
    "rest right": rest,
    "selected leading": selected,
    "selected right": selected,
  });
});

test("an active row of the ring, ringFill, and dot highlights is not inverted", async () => {
  for (const variant of ["ring", "ringFill", "dot"] as const) {
    const states = await slotStates(variant);
    assert.deepEqual(
      states["active leading"],
      { color: colors.primaryDeep, inverted: false },
      variant,
    );
    await cleanupNative();
  }
});
