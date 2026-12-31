/** The native calendar sheet shares its width between the seven day columns. */
import assert from "node:assert/strict";
import { afterEach, test } from "node:test";

import { act, createElement } from "react";
import type { TestInstance } from "test-renderer";

import {
  cleanupNative,
  openModal,
  renderNative,
  resolveNativeStandIns,
} from "./native/nativeRender";

resolveNativeStandIns();
const { DatePickerOverlay } = await import("../../src/date/DatePickerOverlay");
const { CalendarMonth } = await import("../../src/date/CalendarMonth");

afterEach(cleanupNative);

const noop = () => undefined;

function styleOf(node: TestInstance): Record<string, unknown> {
  const { style } = node.props as { style?: unknown };
  const value = typeof style === "function" ? style({}) : style;
  return Object.assign({}, ...[value].flat(Infinity)) as Record<
    string,
    unknown
  >;
}

function find(node: TestInstance, label: string): TestInstance {
  const search = (current: TestInstance): TestInstance | undefined => {
    if (current.props.accessibilityLabel === label) {
      return current;
    }
    for (const child of current.children) {
      const found = typeof child === "string" ? undefined : search(child);
      if (found) {
        return found;
      }
    }
    return undefined;
  };
  const found = search(node);
  assert.ok(found, `no element is named "${label}"`);
  return found;
}

test("the native sheet gives each day an equal, touch-sized column", async () => {
  const { container } = await renderNative(
    createElement(DatePickerOverlay, {
      anchorRef: { current: null },
      onClose: noop,
      onSelect: noop,
      today: "2026-12-31",
      value: "2026-12-14",
    }),
  );
  const day = find(openModal(container), "14 Dec 2026");
  assert.equal(styleOf(day).height, 44);
  assert.equal(styleOf(day).width, undefined);
  assert.equal(styleOf(day.parent as TestInstance).flex, 1);

  const title = find(openModal(container), "December 2026, change year");
  await act(async () => (title.props.onPress ?? title.props.onClick)());
  const year = styleOf(find(openModal(container), "2026"));
  assert.equal(year.flex, 1);
  assert.equal(year.width, undefined);
});

test("a calendar keeps its compact cells by default", async () => {
  const { container } = await renderNative(
    createElement(CalendarMonth, {
      onSelect: noop,
      today: "2026-12-31",
      value: "2026-12-14",
    }),
  );
  const day = styleOf(find(container, "14 Dec 2026"));
  assert.equal(day.height, 34);
  assert.equal(day.width, 34);
});
