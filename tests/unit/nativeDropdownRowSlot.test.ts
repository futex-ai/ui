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
import { distinctTokenColors } from "./native/distinctTokenTheme";

resolveNativeStandIns();
const { DropdownList } = await import("../../src/dropdown/DropdownList");
const { createSharedUiTheme, SharedUiThemeProvider } =
  await import("../../src/theme");

afterEach(cleanupNative);

const theme = createSharedUiTheme({ colors: distinctTokenColors });
const colors = theme.colors;

/** The last slot state that each row's leading and trailing slots received. */
async function slotStates(variant: DropdownHighlightVariant) {
  const states = new Map<string, DropdownRowSlotState>();
  const row = (id: string, selected: boolean, tone?: "danger") => ({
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
    tone,
    type: "item" as const,
  });
  await renderNative(
    createElement(SharedUiThemeProvider, {
      children: createElement(DropdownList, {
        activeId: "active",
        entries: [
          row("active", false),
          row("selected", true),
          row("rest", false),
          row("danger", false, "danger"),
        ],
        highlightVariant: variant,
        maxHeight: 400,
        onClose: () => undefined,
      }),
      theme,
    }),
  );
  return Object.fromEntries(states);
}

test("the solid active row hands its slots the onSolid color and the inversion", async () => {
  const inverted = { color: colors.onSolid, inverted: true };
  const selected = { color: colors.primaryDeep, inverted: false };
  const rest = { color: colors.ink, inverted: false };
  const danger = { color: colors.rose, inverted: false };

  assert.deepEqual(await slotStates("solid"), {
    "active leading": inverted,
    "active right": inverted,
    "danger leading": danger,
    "danger right": danger,
    "rest leading": rest,
    "rest right": rest,
    "selected leading": selected,
    "selected right": selected,
  });
});

test("the active and selected rows of the ring, ringFill, and dot highlights are not inverted", async () => {
  // `ring` and `ringFill` leave a selected row flat, so its slots get `ink`.
  const expected = {
    dot: colors.primaryDeep,
    ring: colors.ink,
    ringFill: colors.ink,
  } as const;
  for (const variant of ["ring", "ringFill", "dot"] as const) {
    const states = await slotStates(variant);
    assert.deepEqual(
      {
        active: states["active leading"],
        selected: states["selected leading"],
      },
      {
        active: { color: colors.primaryDeep, inverted: false },
        selected: { color: expected[variant], inverted: false },
      },
      variant,
    );
    await cleanupNative();
  }
});
