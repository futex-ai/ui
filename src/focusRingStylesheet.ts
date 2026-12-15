/**
 * The library stylesheet of the focus hosts, native resolution.
 *
 * Native has no stylesheet: `useFocusRing` draws the native focus mark as an
 * inline outline, so this hook does nothing.
 * The web sibling `focusRingStylesheet.web.ts` injects the stylesheet.
 */

/** Does nothing on native. `useFocusRing` calls it on every platform. */
export function useFocusRingStylesheet(): void {}
