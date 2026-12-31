// What the MCP never exposes from a Taiga response: server-rendered *_html duplicates (description_html, blocked_note_html, ...),
// so responses carry each text once, and the internal position fields: agents see only the order the screens show, which lists
// already follow (see screen.ts). `keep` lets an internal read keep named keys.
export const HIDDEN_ORDER_KEYS: readonly string[] = ["us_order", "taskboard_order", "sprint_order", "backlog_order", "kanban_order", "epic_order"];
export function sanitizeResponse(value: unknown, keep: readonly string[] = []): unknown {
  if (Array.isArray(value)) return value.map((v) => sanitizeResponse(v, keep));
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, v] of Object.entries(value)) {
      if (key.endsWith("_html") || (HIDDEN_ORDER_KEYS.includes(key) && !keep.includes(key))) continue;
      out[key] = sanitizeResponse(v, keep);
    }
    return out;
  }
  return value;
}
