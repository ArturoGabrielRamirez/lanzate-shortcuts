## Error handling

A library runs inside someone else's app, so a mistake in a shortcut must never take the page down.

- **Never break the host app**: a throwing handler or an invalid registration must not stop other shortcuts from working.
- **Fail loudly in development, safely in production**: warn clearly when the input is wrong (for example an unknown key name or a duplicate registration), and fall back to a harmless behavior. The exact policy for each case is decided in the spec.
- **Fail fast on preconditions**: validate inputs where they enter the API and reject early with a specific message.
- **Specific, actionable messages**: name the shortcut, the scope and what to change. Prefix messages with `[lanzate-shortcuts]`.
- **Clean up always**: listeners, timers and registrations are removed on unmount, including when an error happened.
- **Do not swallow errors silently**: if a handler throws, let the error surface to the app's own error reporting after the library has restored its state.
- **Degrade gracefully**: if storage is unavailable (private mode, quota), keep working in memory.
