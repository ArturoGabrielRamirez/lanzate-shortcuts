/** `event.key` value reported during IME composition: never a match, whatever `matchBy` is. */
export const IME_EVENT_KEY = "Process";

/** `event.key` values of dead or unknown keys: ignored only when matching by key (`event.code` stays reliable). */
export const UNRELIABLE_EVENT_KEYS: ReadonlySet<string> = new Set(["Dead", "Unidentified"]);

/** `event.keyCode` value reported while an IME is active. */
export const IME_KEY_CODE = 229;
