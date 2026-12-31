import { TaigaClient } from "./client.js";
import { HIDDEN_ORDER_KEYS } from "./sanitize.js";

/**
 * The order each Taiga screen shows: the one place that knows it. Rows are read whole with their internal positions (never returned to
 * callers as they are) and sorted as the installed front end does. A tie keeps Taiga's own answer order (order_by ties: newest first),
 * which is what the screen gets too.
 */
export type Row = { id: number; [k: string]: unknown };
export type Screen =
  | { taskboard: number } // Sprint ID. A cell (same Story and status): taskboard_order, then us_order
  | { storyPage: number } // Story ID: its Task list
  | { story: number } // Story ID: its Tasks where the person arranges them, the Taskboard in a Sprint, else the Story page
  | { sprint: number }
  | { backlog: number } // Project ID
  | { kanban: { project: number; status: number } }
  | { epic: number };

const by = (...keys: string[]) => (a: Row, b: Row) => {
  const rank = (row: Row, key: string) => (typeof row[key] === "number" ? (row[key] as number) : Number.MAX_SAFE_INTEGER);
  for (const key of keys) {
    const diff = rank(a, key) - rank(b, key);
    if (diff) return diff;
  }
  return 0;
};

/** Stories inside a Sprint, also as a Sprint response nests them. */
export const inSprintOrder = (rows: Row[]) => [...rows].sort(by("sprint_order", "backlog_order", "ref"));

/** The whole list with the given rows in their new sequence, in the places they already take. */
export const inPlace = (all: Row[], seq: Row[]) => {
  const moved = new Set(seq.map((row) => row.id));
  let next = 0;
  return all.map((row) => (moved.has(row.id) ? seq[next++] : row));
};

export async function readScreen(client: TaigaClient, screen: Screen, filters: Record<string, unknown> = {}): Promise<Row[]> {
  const read = async (path: string, field: string, params: Record<string, unknown>) =>
    (await client.getKeeping(HIDDEN_ORDER_KEYS, path, { ...filters, ...params, order_by: field })) as Row[];
  if ("taskboard" in screen) return (await read("/tasks", "us_order", { milestone: screen.taskboard })).sort(by("taskboard_order"));
  if ("storyPage" in screen) return (await read("/tasks", "us_order", { user_story: screen.storyPage })).sort(by("us_order"));
  if ("story" in screen) {
    // Dragging on the Taskboard leaves the Story page position behind, so a Sprint Story is read by the Taskboard one.
    const rows = await read("/tasks", "us_order", { user_story: screen.story });
    return rows.sort(by(rows.some((row) => row.milestone) ? "taskboard_order" : "us_order"));
  }
  if ("sprint" in screen) return inSprintOrder(await read("/userstories", "sprint_order", { milestone: screen.sprint }));
  if ("backlog" in screen) return (await read("/userstories", "backlog_order", { project: screen.backlog, milestone__isnull: true })).sort(by("backlog_order"));
  if ("kanban" in screen) return (await read("/userstories", "kanban_order", screen.kanban)).sort(by("kanban_order"));
  return (await read("/userstories", "epic_order", { epic: screen.epic })).sort(by("epic_order"));
}

/**
 * The Tasks above and below one on its screen, in place of Taiga's own `neighbors`, which follows no screen: its Taskboard cell in a Sprint,
 * its Story page outside one.
 */
export async function withScreenNeighbors(client: TaigaClient, data: unknown) {
  const task = data as Row;
  const rows = task.milestone
    ? (await readScreen(client, { taskboard: task.milestone as number })).filter((row) => row.user_story === task.user_story && row.status === task.status)
    : task.user_story
      ? await readScreen(client, { storyPage: task.user_story as number })
      : [];
  const at = rows.findIndex((row) => row.id === task.id);
  const card = (row?: Row) => (row ? { id: row.id, ref: row.ref, subject: row.subject } : null);
  return { ...task, neighbors: { previous: card(rows[at - 1]), next: card(at < 0 ? undefined : rows[at + 1]) } };
}

/** A Story response with the Tasks it nests in the order of `story`; Taiga nests them by creation and without positions. */
export async function withScreenTasks(client: TaigaClient, data: unknown) {
  const story = data as Row & { tasks?: Row[] };
  if (!story.tasks?.length) return story;
  const order = (await readScreen(client, { story: story.id })).map((row) => row.id);
  return { ...story, tasks: [...story.tasks].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)) };
}
