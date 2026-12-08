/** Appends `id` to a space-separated id list without repeating it. */
export function appendId(existing: unknown, id: string): string {
  if (typeof existing !== "string" || existing.trim() === "") return id;
  return existing.split(/\s+/).includes(id) ? existing : `${existing} ${id}`;
}
