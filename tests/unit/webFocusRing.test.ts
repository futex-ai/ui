/**
 * The focus mark of `useFocusRing` on web. The library stylesheet paints the
 * glow from `:focus-visible`, so the hook gives the same CSS variables before
 * and after focus. The native outline and the theme's `focusOutline` do not
 * reach the web.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { act, createElement } from "react";
import { createRoot } from "test-renderer";

import { resolveWebFirst } from "./webResolution";

// Load the hook as the web build resolves it: the seam's `Platform` is web.
resolveWebFirst();
const { useFocusRing } = await import("../../src/focusRing");
const { SharedUiThemeProvider } = await import("../../src/theme");

// React's `act` warns unless the environment says that it runs tests.
Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true);

/** The glow color of the default theme: `primary` #4f7864 at 0.35. */
const GLOW = "rgba(79, 120, 100, 0.35)";

type FocusRing = ReturnType<typeof useFocusRing>;

/** A focused element as a browser gives it after a key press. */
function keyboardFocusTarget() {
  return {
    addEventListener: () => undefined,
    matches: (selector: string) => selector === ":focus-visible",
    removeEventListener: () => undefined,
  };
}

test("on web a focused ring keeps its CSS glow and ignores the theme's focusOutline", async () => {
  const rendered: FocusRing[] = [];
  function InsetHost() {
    rendered.push(useFocusRing({ offset: -2 }));
    return null;
  }
  const root = createRoot();
  await act(async () =>
    root.render(
      createElement(SharedUiThemeProvider, {
        children: createElement(InsetHost),
        theme: { colors: { focusOutline: "rgba(198, 243, 94, 0.5)" } },
      }),
    ),
  );
  const last = () => {
    const ring = rendered.at(-1);
    assert.ok(ring, "the host rendered");
    return ring;
  };
  const glowVariables = {
    "--firna-focus-ring-color": GLOW,
    "--firna-focus-ring-width": "4px",
  };
  assert.deepEqual(last().focusRingVariables, glowVariables, "before focus");

  await act(async () =>
    last().onFocus({ currentTarget: keyboardFocusTarget() }),
  );
  assert.equal(last().focusVisible, true, "a keyboard focus is visible");
  assert.deepEqual(last().focusRingVariables, glowVariables, "after focus");
  assert.deepEqual(last().focusRingStyle, {
    boxShadow: `inset 0 0 0 4px ${GLOW}`,
    outlineStyle: "none",
  });
  await act(async () => root.unmount());
});
