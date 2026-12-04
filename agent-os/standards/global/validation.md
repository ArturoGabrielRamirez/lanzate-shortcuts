## Validation

- **Validate at the API boundary**: check key strings, option values and scope names when they are registered, not when they fire.
- **Fail early**: reject invalid input before it reaches the registry or the store.
- **Allowlists over blocklists**: define the accepted key names, modifiers and options, and reject the rest.
- **Specific messages**: say which value is wrong and what is accepted.
- **Type and format checks**: TypeScript types are not enough for values that come from users or from storage. Parse persisted values defensively and fall back to defaults.
- **Consistent**: the same validation applies to every entry point (hook, component prop, core function).
- **Sanitize what you render**: labels are rendered as text. Never inject them as HTML.
