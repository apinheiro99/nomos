import { TaigaClient } from "./client.js";
import { inPlace, readScreen, type Row } from "./screen.js";

/**
 * The Sprint follows the Kanban, which is where Stories are reordered: in each open Sprint, the Stories of one Kanban column (status and
 * swimlane) take that column's order in the places they already hold in the Sprint list, so the order between columns stays. Nothing is
 * stored: each pass reads both screens and writes only the Sprint that differs.
 */
export async function followKanbanOrder(client: TaigaClient, project: number) {
  const open = (await client.getAll("/milestones", { project, closed: false })) as { id: number }[];
  const columns = new Map<number, Row[]>();
  const column = async (status: number) => {
    if (!columns.has(status)) columns.set(status, await readScreen(client, { kanban: { project, status } }));
    return columns.get(status)!;
  };
  const refused: number[] = [];
  for (const { id } of open) {
    const shown = await readScreen(client, { sprint: id });
    const inSprint = new Set(shown.map((s) => s.id));
    let wanted = shown;
    for (const status of new Set(shown.map((s) => s.status as number))) {
      const rows = (await column(status)).filter((s) => inSprint.has(s.id));
      for (const swimlane of new Set(rows.map((s) => s.swimlane))) wanted = inPlace(wanted, rows.filter((s) => s.swimlane === swimlane));
    }
    if (wanted.every((s, i) => s.id === shown[i].id)) continue;
    if (await wouldMoveATask(client, project, wanted, id)) refused.push(id);
    else await writeSprintOrder(client, project, id, wanted);
  }
  if (refused.length) throw new Error(`Sprint ${refused.join(", ")} not reordered: a Task of its Stories is in another Sprint`);
}

/** Every governed Taiga project, one after the other; one that fails is reported and does not stop the rest. */
export async function followKanbanOrders(
  client: TaigaClient,
  projects: { name: string; connector: string; connectorProject: string; activeVersion: number | null }[],
  report: (message: string) => void,
) {
  for (const p of projects) {
    if (p.connector !== "taiga" || p.activeVersion === null) continue;
    try {
      await followKanbanOrder(client, Number(p.connectorProject));
    } catch (error) {
      report(`nomos sprint order of project ${p.name}: ${(error as Error).message}\n`);
    }
  }
}

/** The backlog and Sprint writes also set the Sprint of the Stories' Tasks: a Task that is elsewhere would be moved by them. */
export async function wouldMoveATask(client: TaigaClient, project: number, stories: Row[], milestone: number | null) {
  const moved = new Set(stories.map((s) => s.id));
  const tasks = (await client.getAll("/tasks", { project })) as { user_story: number | null; milestone: number | null }[];
  return tasks.some((t) => t.user_story !== null && moved.has(t.user_story) && t.milestone !== milestone);
}

export async function writeSprintOrder(client: TaigaClient, project: number, milestone: number, stories: Row[]) {
  await client.post("/userstories/bulk_update_milestone", { project_id: project, milestone_id: milestone, bulk_stories: stories.map((s, i) => ({ us_id: s.id, order: i + 1 })) });
}

export async function writeKanbanOrder(client: TaigaClient, project: number, status: number, swimlane: number | null, stories: Row[]) {
  await client.post("/userstories/bulk_update_kanban_order", {
    project_id: project, status_id: status, ...(swimlane === null ? {} : { swimlane_id: swimlane }), bulk_userstories: stories.map((s) => s.id),
  });
}
