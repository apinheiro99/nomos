import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { TaigaClient } from "../client.js";
import { followSprintOrder, writeKanbanOrder } from "../kanban-sync.js";
import { inPlace, readScreen, type Row, type Screen } from "../screen.js";

const asResult = (body: unknown, isError = false) => ({
  ...(isError ? { isError: true as const } : {}),
  content: [{ type: "text" as const, text: JSON.stringify(body) }],
});
const ids = (rows: Row[]) => rows.map((r) => r.id);

// Where the moved item lands: next to an anchor, on its before/after side.
function plan(items: Row[], id: number, a: { direction?: string; before_id?: number; after_id?: number }) {
  const idx = items.findIndex((i) => i.id === id);
  if (idx < 0) return { error: "not_in_container" as const };
  let anchor: Row | undefined;
  let side: "before" | "after";
  if (a.direction === "up" || a.direction === "down") {
    anchor = items[a.direction === "up" ? idx - 1 : idx + 1];
    side = a.direction === "up" ? "before" : "after";
    if (!anchor) return { noop: a.direction === "up" ? "already_first" : "already_last" };
  } else {
    side = a.before_id !== undefined ? "before" : "after";
    anchor = items.find((i) => i.id === (a.before_id ?? a.after_id));
    if (!anchor) return { error: "anchor_not_in_container" as const };
    if (anchor.id === id) return { error: "anchor_is_self" as const };
  }
  const rest = items.filter((i) => i.id !== id);
  const at = rest.findIndex((i) => i.id === anchor!.id) + (side === "after" ? 1 : 0);
  const seq = [...rest.slice(0, at), items[idx], ...rest.slice(at)];
  if (ids(seq).join() === ids(items).join()) return { noop: "already_in_place" };
  return { seq };
}

export function registerMoveTools(server: McpServer, client: TaigaClient) {
  const tasksOf = async (project: number) => (await client.getAll("/tasks", { project })) as { user_story: number | null; milestone: number | null }[];
  // The backlog and Sprint writes also set the Sprint of the Stories' Tasks: a Task that is elsewhere would be moved by them.
  const wouldMoveATask = async (project: number, stories: Row[], milestone: number | null) => {
    const moved = new Set(ids(stories));
    return (await tasksOf(project)).some((t) => t.user_story !== null && moved.has(t.user_story) && t.milestone !== milestone);
  };

  const writeSprintOrder = async (project: number, milestone: number, stories: Row[]) => {
    await client.post("/userstories/bulk_update_milestone", { project_id: project, milestone_id: milestone, bulk_stories: stories.map((s, i) => ({ us_id: s.id, order: i + 1 })) });
  };

  server.tool(
    "taiga_move",
    "Move a Task or Story by intent (direction up/down, or before_id/after_id) in the order the screen shows; raw positions are never used. kind task = its Taskboard cell (same Story and status; container_id = Sprint), and the Story page Task list follows; story_in_sprint (container_id = Sprint); story_in_backlog (container_id = Project); story_in_kanban (container_id = the Story's status, within its swimlane; the Kanban follows the Sprint, so Stories of one Sprint move there too); story_in_epic (container_id = Epic); sprint = the list of Sprints, which cannot be reordered. Re-reads after writing and returns the verified order; boundary and in-place moves write nothing.",
    {
      kind: z.enum(["task", "story_in_sprint", "story_in_backlog", "story_in_kanban", "story_in_epic", "sprint"]),
      id: z.number().describe("ID of the item to move (Task, Story or Sprint ID)"),
      container_id: z.number().describe("Sprint ID for task/story_in_sprint; Project ID for story_in_backlog and sprint; status ID for story_in_kanban; Epic ID for story_in_epic"),
      direction: z.enum(["up", "down"]).optional(),
      before_id: z.number().optional().describe("Place the item right before this sibling ID"),
      after_id: z.number().optional().describe("Place the item right after this sibling ID"),
    },
    async ({ kind, id, container_id, direction, before_id, after_id }) => {
      const intents = [direction, before_id, after_id].filter((x) => x !== undefined).length;
      if (intents !== 1) return asResult({ moved: false, code: "invalid_intent", message: "Provide exactly one of direction, before_id, after_id." }, true);
      if (kind === "sprint") {
        return asResult({ moved: false, code: "sprint_order_unsupported", message: "The list of Sprints follows their dates and cannot be reordered." }, true);
      }
      const fail = (code: string) => asResult({ moved: false, code }, true);
      // Plan on what the screen shows, write, and read the screen again.
      // `storyPage` is the second screen of a Task move: the same Tasks, as the Story page lists them.
      const move = async (read: () => Promise<Row[]>, write: (seq: Row[]) => Promise<string | void>, storyPage?: () => Promise<number[]>) => {
        const items = await read();
        const p = plan(items, id, { direction, before_id, after_id });
        if ("error" in p) return fail(p.error!);
        if ("noop" in p) return asResult({ moved: false, noop: p.noop, order: ids(items) });
        let refused: string | void;
        try {
          refused = await write(p.seq!);
        } catch (error) {
          // Writes are not one transaction: say what the screens show now, so a half-done move is seen.
          const order = ids(await read());
          return asResult({ moved: order.join() !== ids(items).join(), code: "write_failed", message: (error as Error).message, verified: false, order, ...(storyPage ? { story_page: await storyPage() } : {}) }, true);
        }
        if (refused) return fail(refused);
        const order = ids(await read());
        const verified = order.join() === ids(p.seq!).join() && (!storyPage || (await storyPage()).join() === order.join());
        return asResult({ moved: true, order, verified }, !verified);
      };
      const numbered = (rows: Row[]) => rows.map((t, i) => ({ task_id: t.id, order: i + 1 }));

      if (kind === "task") {
        const task = (await client.get(`/tasks/${id}`)) as { project: number; milestone: number; status: number; user_story: number | null };
        if (task.milestone !== container_id) return fail("container_is_not_the_task_sprint");
        const board = () => readScreen(client, { taskboard: container_id });
        const cell = (t: Row) => t.status === task.status && t.user_story === task.user_story;
        const story = task.user_story;
        return move(
          async () => (await board()).filter(cell),
          async (seq) => {
            // The whole status column is numbered, so no Task of another Story is shifted or left tied.
            const column = inPlace((await board()).filter((t) => t.status === task.status), seq);
            await client.post("/tasks/bulk_update_taskboard_order", { project_id: task.project, status_id: task.status, milestone_id: container_id, bulk_tasks: numbered(column) });
            if (story === null) return;
            const sprintTasks = (await client.getKeeping(["us_order"], "/tasks", { milestone: container_id, order_by: "us_order" })) as Row[];
            await client.post("/tasks/bulk_update_us_order", { project_id: task.project, milestone_id: container_id, bulk_tasks: numbered(inPlace(sprintTasks, seq)) });
          },
          story === null ? undefined : async () => ids((await readScreen(client, { storyPage: story })).filter(cell)),
        );
      }

      const on = (screen: Screen) => () => readScreen(client, screen);
      if (kind === "story_in_epic") {
        // The relation has no id of its own, it is addressed by the Story. Set in ascending order, Taiga's shift never reaches the earlier ones.
        return move(on({ epic: container_id }), async (seq) => {
          for (const [i, s] of seq.entries()) await client.patch(`/epics/${container_id}/related_userstories/${s.id}`, { order: i + 1 });
        });
      }

      const story = (await client.get(`/userstories/${id}`)) as { project: number; milestone: number | null; status: number; swimlane: number | null };
      if (kind === "story_in_kanban") {
        if (story.status !== container_id) return fail("container_is_not_the_story_status");
        const column = on({ kanban: { project: story.project, status: container_id } });
        return move(
          async () => (await column()).filter((s) => s.swimlane === story.swimlane),
          async (seq) => {
            // The Kanban follows the Sprint, so what is asked among Stories of one Sprint is written there too, or it would be undone.
            const sprints = new Map<number, Row[]>();
            for (const s of seq) if (s.milestone) sprints.set(s.milestone as number, [...(sprints.get(s.milestone as number) ?? []), s]);
            const open = (await client.getAll("/milestones", { project: story.project, closed: false })) as { id: number; estimated_start: string }[];
            const asked = seq.flatMap((s) => open.find((m) => m.id === s.milestone) ?? []);
            if (asked.some((m, i) => i > 0 && (m.estimated_start.localeCompare(asked[i - 1].estimated_start) || m.id - asked[i - 1].id) < 0)) return "kanban_follows_sprint_dates";
            const own = story.milestone === null ? undefined : sprints.get(story.milestone);
            if (own && open.some((m) => m.id === story.milestone)) {
              const shown = await readScreen(client, { sprint: story.milestone! });
              const wanted = inPlace(shown, own);
              if (ids(wanted).join() !== ids(shown).join()) {
                if (await wouldMoveATask(story.project, wanted, story.milestone!)) return "would_change_a_task_sprint";
                await writeSprintOrder(story.project, story.milestone!, wanted);
              }
            }
            await writeKanbanOrder(client, story.project, container_id, story.swimlane, seq);
          },
        );
      }
      if (kind === "story_in_backlog") {
        return move(on({ backlog: container_id }), async (seq) => {
          if (await wouldMoveATask(container_id, seq, null)) return "would_change_a_task_sprint";
          await client.post("/userstories/bulk_update_backlog_order", { project_id: container_id, bulk_userstories: ids(seq) });
        });
      }
      return move(on({ sprint: container_id }), async (seq) => {
        if (await wouldMoveATask(story.project, seq, container_id)) return "would_change_a_task_sprint";
        await writeSprintOrder(story.project, container_id, seq);
        await followSprintOrder(client, story.project);
      });
    },
  );
}
