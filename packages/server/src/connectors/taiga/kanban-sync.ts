import type { TaigaClient } from "./client.js";
import { inPlace, readScreen, type Row } from "./screen.js";

/**
 * The Kanban follows the Sprint: in each column (status and swimlane) the Stories of open Sprints take the order of the Sprint screen,
 * Sprints by their dates, and every other Story keeps its place. Taiga sends nothing when a card is only dragged, so this is run on a timer.
 * Nothing is stored: the Sprint is the source.
 */
export async function followSprintOrder(client: TaigaClient, project: number): Promise<void> {
  const open = (await client.getAll("/milestones", { project, closed: false })) as { id: number; estimated_start: string }[];
  const sprints = [...open].sort((a, b) => a.estimated_start.localeCompare(b.estimated_start) || a.id - b.id);
  const planned: Row[] = [];
  for (const sprint of sprints) planned.push(...(await readScreen(client, { sprint: sprint.id })));
  const rank = new Map(planned.map((story, i) => [story.id, i]));
  for (const status of new Set(planned.map((story) => story.status as number))) {
    // Read right before writing: the write also states the status of the Stories.
    const column = await readScreen(client, { kanban: { project, status } });
    for (const swimlane of new Set(column.map((story) => story.swimlane as number | null))) {
      const cell = column.filter((story) => story.swimlane === swimlane);
      const wanted = inPlace(cell, cell.filter((story) => rank.has(story.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!));
      if (wanted.some((story, i) => story.id !== cell[i].id)) await writeKanbanOrder(client, project, status, swimlane, wanted);
    }
  }
}

/** Every governed Taiga project, one at a time; one that fails is reported and does not stop the others. */
export async function followSprintOrders(client: TaigaClient, projects: { name: string; connector: string; connectorProject: string; activeVersion: number | null }[], report: (message: string) => void): Promise<void> {
  for (const project of projects) {
    if (project.connector !== "taiga" || project.activeVersion === null) continue;
    await followSprintOrder(client, Number(project.connectorProject)).catch((error: Error) => report(`nomos kanban order: ${project.name}: ${error.message}\n`));
  }
}

export async function writeKanbanOrder(client: TaigaClient, project: number, status: number, swimlane: number | null, stories: Row[]): Promise<void> {
  await client.post("/userstories/bulk_update_kanban_order", { project_id: project, status_id: status, ...(swimlane === null ? {} : { swimlane_id: swimlane }), bulk_userstories: stories.map((story) => story.id) });
}
