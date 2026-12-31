import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { TaigaClient } from "../client.js";
import { wouldMoveATask, writeKanbanOrder, writeSprintOrder } from "../order-sync.js";
import { inPlace, readScreen, type Row } from "../screen.js";

const asResult = (body: unknown, isError = false) => ({
  ...(isError ? { isError: true as const } : {}),
  content: [{ type: "text" as const, text: JSON.stringify(body) }],
});
const ids = (rows: Row[]) => rows.map((r) => r.id);
const same = (a: Row[], b: Row[]) => ids(a).join() === ids(b).join();
// The other screen takes the same relative order, for the items both show.
const like = (list: Row[], seq: Row[]) => {
  const shown = new Set(ids(list));
  return inPlace(list, seq.filter((row) => shown.has(row.id)));
};
type Intent = { position?: number; direction?: "up" | "down"; before_id?: number; after_id?: number };

// The list with the item where it was asked to be.
function plan(items: Row[], id: number, a: Intent) {
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) return { error: "not_in_container" as const };
  const rest = items.filter((i) => i.id !== id);
  let at: number;
  if (a.position !== undefined) {
    if (a.position > items.length) return { error: "position_out_of_range" as const };
    at = a.position - 1;
  } else if (a.direction) {
    if (a.direction === "up" && idx === 0) return { noop: "already_first" };
    if (a.direction === "down" && idx === items.length - 1) return { noop: "already_last" };
    at = a.direction === "up" ? idx - 1 : idx + 1;
  } else {
    const anchor = a.before_id ?? a.after_id;
    if (anchor === id) return { error: "anchor_is_self" as const };
    const found = rest.findIndex((i) => i.id === anchor);
    if (found < 0) return { error: "anchor_not_in_container" as const };
    at = found + (a.before_id !== undefined ? 0 : 1);
  }
  const seq = [...rest.slice(0, at), items[idx], ...rest.slice(at)];
  return same(seq, items) ? { noop: "already_in_place" } : { seq };
}

export function registerMoveTools(server: McpServer, client: TaigaClient) {
  server.tool(
    "taiga_move",
    "Move a Task or a Story to another place in the order the screen shows. Say only what it is, which one, and where: position (1 = top), direction, before_id or after_id. NOMOS finds the lists. A Task moves in its Taskboard cell (same Story and status) and on the Story page; outside a Sprint, in its Story's list. A Story moves in its Sprint and in its Kanban column together (outside a Sprint: Backlog and Kanban column); position counts in the Sprint list (or Backlog). Re-reads after writing and answers verified; a move to where it already is writes nothing.",
    {
      kind: z.enum(["task", "story"]),
      id: z.number().describe("ID of the Task or Story to move"),
      position: z.number().int().min(1).optional().describe("New place in the list, 1 = top"),
      direction: z.enum(["up", "down"]).optional(),
      before_id: z.number().optional().describe("Place it right before this one"),
      after_id: z.number().optional().describe("Place it right after this one"),
    },
    async ({ kind, id, ...intent }) => {
      if (Object.values(intent).filter((x) => x !== undefined).length !== 1) {
        return asResult({ moved: false, code: "invalid_intent", message: "Provide exactly one of position, direction, before_id, after_id." }, true);
      }
      const fail = (code: string) => asResult({ moved: false, code }, true);
      // `shows` reads every screen the write touches: the answer says they agree only after reading them again.
      const apply = async (items: Row[], seq: Row[], write: () => Promise<void>, shows: () => Promise<Record<string, number[]>>, want: Record<string, number[]>) => {
        try {
          await write();
        } catch (error) {
          // Writes are not one transaction: say what the screens show now, so a half-done move is seen.
          const now = await shows();
          const moved = now.order!.join() !== ids(items).join();
          return asResult({ moved, code: "write_failed", message: (error as Error).message, verified: false, ...now }, true);
        }
        const now = await shows();
        const verified = Object.entries(want).every(([screen, list]) => now[screen]!.join() === list.join());
        return asResult({ moved: true, order: now.order, verified }, !verified);
      };
      const refuse = (p: { error?: string; noop?: string }, items: Row[]) => (p.error ? fail(p.error) : asResult({ moved: false, noop: p.noop, order: ids(items) }));
      const numbered = (rows: Row[]) => rows.map((t, i) => ({ task_id: t.id, order: i + 1 }));

      if (kind === "task") {
        const task = (await client.get(`/tasks/${id}`)) as { project: number; milestone: number | null; status: number; user_story: number | null };
        const { milestone, user_story: story } = task;
        if (milestone === null && story === null) return fail("task_is_in_no_list");
        const board = () => readScreen(client, { taskboard: milestone! });
        const cell = (t: Row) => (milestone === null ? true : t.status === task.status && t.user_story === story);
        const read = async () => (await (milestone === null ? readScreen(client, { storyPage: story! }) : board())).filter(cell);
        const page = milestone !== null && story !== null ? async () => ids((await readScreen(client, { storyPage: story })).filter(cell)) : undefined;
        const items = await read();
        const p = plan(items, id, intent);
        if (!p.seq) return refuse(p, items);
        const seq = p.seq;
        return apply(
          items,
          seq,
          async () => {
            if (milestone !== null) {
              // The whole status column is numbered, so no Task of another Story is shifted or left tied.
              const column = inPlace((await board()).filter((t) => t.status === task.status), seq);
              await client.post("/tasks/bulk_update_taskboard_order", { project_id: task.project, status_id: task.status, milestone_id: milestone, bulk_tasks: numbered(column) });
            }
            if (story === null) return;
            const scope = milestone === null ? { user_story: story } : { milestone };
            const all = (await client.getKeeping(["us_order"], "/tasks", { ...scope, order_by: "us_order" })) as Row[];
            await client.post("/tasks/bulk_update_us_order", { project_id: task.project, ...(milestone === null ? {} : { milestone_id: milestone }), bulk_tasks: numbered(inPlace(all, seq)) });
          },
          async () => ({ order: ids(await read()), ...(page ? { story_page: await page() } : {}) }),
          { order: ids(seq), ...(page ? { story_page: ids(seq) } : {}) },
        );
      }

      const story = (await client.get(`/userstories/${id}`)) as { project: number; milestone: number | null; status: number; swimlane: number | null };
      const { project, milestone, status, swimlane } = story;
      // A Story is on two screens: its Sprint (or the Backlog) and its Kanban column.
      const readHome = () => readScreen(client, milestone === null ? { backlog: project } : { sprint: milestone });
      const readColumn = async () => (await readScreen(client, { kanban: { project, status } })).filter((s) => s.swimlane === swimlane);
      const [home, column] = [await readHome(), await readColumn()];
      // A neighbour that is not in the Sprint (or Backlog) is looked for in the column.
      const anchor = intent.before_id ?? intent.after_id;
      const inColumn = anchor !== undefined && !ids(home).includes(anchor) && ids(column).includes(anchor);
      const items = inColumn ? column : home;
      const p = plan(items, id, intent);
      if (!p.seq) return refuse(p, items);
      const nextHome = inColumn ? like(home, p.seq) : p.seq;
      const nextColumn = inColumn ? p.seq : like(column, p.seq);
      // Checked before the first write, so a refusal leaves both screens as they were.
      if (!same(home, nextHome) && (await wouldMoveATask(client, project, nextHome, milestone))) return fail("would_change_a_task_sprint");
      return apply(
        items,
        p.seq,
        async () => {
          if (!same(column, nextColumn)) await writeKanbanOrder(client, project, status, swimlane, nextColumn);
          if (same(home, nextHome)) return;
          if (milestone === null) await client.post("/userstories/bulk_update_backlog_order", { project_id: project, bulk_userstories: ids(nextHome) });
          else await writeSprintOrder(client, project, milestone, nextHome);
        },
        async (): Promise<Record<string, number[]>> => {
          const [h, c] = [ids(await readHome()), ids(await readColumn())];
          return inColumn ? { order: c, sprint_or_backlog: h } : { order: h, kanban_column: c };
        },
        inColumn ? { order: ids(nextColumn), sprint_or_backlog: ids(nextHome) } : { order: ids(nextHome), kanban_column: ids(nextColumn) },
      );
    },
  );
}
