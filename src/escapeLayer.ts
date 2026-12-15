/**
 * Shared Escape-dismiss layer stack for overlay surfaces.
 *
 * Modals, dropdowns, popovers, and comboboxes each register a layer while they
 * are open. A single document-level `keydown` capture listener routes Escape to
 * the top-most (most recently opened) layer only, then swallows the event. So a
 * dropdown opened inside a modal closes itself on Escape while the modal beneath
 * it — which holds a layer of its own — stays open.
 *
 * This is needed because the modal and the dropdown both listen for Escape on
 * `document` in the capture phase. Listeners on the same node fire in
 * registration order, and the modal (mounted first) fires first, so the
 * dropdown's `stopPropagation()` cannot stop it — `stopPropagation` never blocks
 * same-node listeners, and `stopImmediatePropagation` would be too late. Routing
 * Escape through one shared listener that consults a stack makes "only the
 * top-most overlay closes" hold regardless of registration order.
 *
 * Contract: while any layer is open the shared listener consumes Escape
 * (`preventDefault` + `stopImmediatePropagation`), so document/window-level
 * Escape handlers in the host app do not also fire. An open overlay owns Escape.
 *
 * Native has no document listener. Its dialogs, sheets, and combobox results
 * push layers too, each with the layer of its frame as `parent`, and a native
 * dialog sends the VoiceOver escape gesture to {@link dispatchEscape}
 * (`escapeGesture.ts`).
 */

export type EscapeLayer = {
  /** Invoked when Escape fires while this layer is the top of the stack. */
  onEscape: () => void;
  /**
   * The layer of the overlay that this one opened inside, if it gave one. A
   * layer goes below each open layer that opened inside it. So an overlay
   * that opens in the same render commit as its frame still sits above the
   * frame, although React registers the inner overlay first.
   */
  parent?: EscapeLayer;
};

const layers: EscapeLayer[] = [];
let listening = false;

/**
 * Registers a layer as the new top of the stack, or below the lowest open
 * layer that opened inside it.
 */
export function pushEscapeLayer(layer: EscapeLayer): void {
  const inner = layers.findIndex((open) => opensInside(open, layer));
  if (inner === -1) {
    layers.push(layer);
  } else {
    layers.splice(inner, 0, layer);
  }
  startListening();
}

function opensInside(layer: EscapeLayer, outer: EscapeLayer): boolean {
  for (let parent = layer.parent; parent; parent = parent.parent) {
    if (parent === outer) {
      return true;
    }
  }
  return false;
}

/** Removes a previously pushed layer, wherever it now sits in the stack. */
export function removeEscapeLayer(layer: EscapeLayer): void {
  const index = layers.lastIndexOf(layer);
  if (index !== -1) {
    layers.splice(index, 1);
  }
  if (layers.length === 0) {
    stopListening();
  }
}

/** The most recently pushed layer still on the stack, or `null` when empty. */
export function topEscapeLayer(): EscapeLayer | null {
  return layers.length > 0 ? layers[layers.length - 1] : null;
}

/**
 * Routes a single Escape press to the top layer. Returns `true` when a layer
 * was present (and so handled it), letting the caller swallow the native event.
 */
export function dispatchEscape(): boolean {
  const top = topEscapeLayer();
  if (!top) {
    return false;
  }
  top.onEscape();
  return true;
}

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key !== "Escape") {
    return;
  }
  if (dispatchEscape()) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}

function startListening(): void {
  if (listening || typeof document === "undefined") {
    return;
  }
  document.addEventListener("keydown", handleKeyDown, true);
  listening = true;
}

function stopListening(): void {
  if (!listening || typeof document === "undefined") {
    return;
  }
  document.removeEventListener("keydown", handleKeyDown, true);
  listening = false;
}
