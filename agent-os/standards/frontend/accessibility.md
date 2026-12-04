## Accessibility

A keyboard-shortcuts library is an accessibility feature, so it must not get in the way of assistive technology.

- **Semantic HTML**: render key hints with `<kbd>`. Use real buttons and links for anything interactive.
- **`aria-keyshortcuts`**: set it on the element a shortcut acts on, when there is one.
- **Never hijack assistive tech**: do not fire shortcuts while the user types in an input, textarea or contenteditable, or during IME composition, unless the shortcut opts in explicitly. Do not use keys that screen readers or the browser own without an opt-in.
- **Disabled means absent**: `disabled` mode leaves no hints, attributes or listeners in the DOM.
- **Keyboard navigation**: every interactive component is reachable and operable with the keyboard, with a visible focus indicator.
- **Color contrast**: the default theme meets 4.5:1 for text, and nothing relies on color alone. Honor `forced-colors` and `prefers-contrast`.
- **Reduced motion**: honor `prefers-reduced-motion`.
- **ARIA only when needed**: prefer native semantics, and use ARIA to enhance complex components.
- **Focus management**: components that open or close (such as a help dialog) move focus in and restore it on close.
- **Test with a screen reader**: verify the hints and the bar are announced sensibly before a release.
