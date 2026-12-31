import { z } from "zod";
import { withUuid } from "../identity.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { TaigaClient } from "../client.js";
import { listPage, pageArg, screenPage } from "./pagination.js";
import { badDescription, bulkRefused, descriptionField, type CardContracts, contractIn, type ProjectContracts } from "./description.js";
import { descriptionContract } from "@nomos/shared";
import { withScreenNeighbors } from "../screen.js";
import { canonicalizeText, projectResolver, projectTypeResolver } from "../references.js";

/** A linked Task inherits the Sprint of its Story: another one is refused instead of silently ignored by Taiga. */
const sprintConflict = (milestone: number, storyId: number, storyMilestone: number | null | undefined) => ({
  isError: true,
  content: [{ type: "text" as const, text: `milestone ${milestone} conflicts with user story ${storyId} (milestone ${storyMilestone ?? "none"}): a linked task inherits the story's Sprint. Update the story's milestone first, or omit milestone.` }],
});

export function registerTaskTools(server: McpServer, client: TaigaClient, contracts: CardContracts = {}, projectContracts?: ProjectContracts) {
  const sections = contracts.task === undefined ? descriptionContract("task") : contracts.task;
  server.tool(
    "taiga_tasks_list",
    "List tasks with optional filters. With user_story or milestone they come in the order the screen shows (Story page or Taskboard cell). Pages of 30: when the answer is {results, has_more, next_page}, ask again with page = next_page.",
    {
      page: pageArg,
      project: z.number().optional().describe("Project ID"),
      status: z.number().optional().describe("Status ID"),
      tags: z.string().optional().describe("Comma-separated tags"),
      user_story: z.number().optional().describe("User Story ID"),
      role: z.number().optional().describe("Role ID"),
      owner: z.number().optional().describe("Owner user ID"),
      milestone: z.number().optional().describe("Milestone ID"),
      watchers: z.number().optional().describe("Watcher user ID"),
      assigned_to: z.number().optional().describe("Assigned user ID"),
      status__is_closed: z.boolean().optional(),
      exclude_status: z.number().optional(),
      exclude_tags: z.string().optional(),
      exclude_assigned_to: z.number().optional(),
      exclude_role: z.number().optional(),
      exclude_owner: z.number().optional(),
      order_by: z.string().optional(),
    },
    async (params) => {
      const screen = params.user_story !== undefined ? { storyPage: params.user_story } : params.milestone !== undefined ? { taskboard: params.milestone } : undefined;
      const data = screen && !params.order_by ? await screenPage(client, screen, params) : await listPage(client, "/tasks", params);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_tasks_create",
    "Create a new task. A task linked to a user_story inherits that story's Sprint; milestone is otherwise available for standalone tasks.",
    {
      project: z.number().describe("Project ID"),
      subject: z.string().describe("Task subject"),
      description: descriptionField("The card description, required.", sections),
      assigned_to: z.number().optional(),
      blocked_note: z.string().optional(),
      is_blocked: z.boolean().optional(),
      is_closed: z.boolean().optional(),
      is_iocaine: z.boolean().optional(),
      milestone: z.number().optional().describe("Sprint ID, standalone tasks only. With user_story the Sprint is inherited from the story: a different value is rejected"),
      status: z.number().optional(),
      user_story: z.number().optional().describe("User Story ID"),
      tags: z.array(z.string()).optional(),
      watchers: z.array(z.number()).optional(),
    },
    async (params) => {
      const invalid = badDescription("task", params.description, await contractIn(projectContracts, "task", () => params.project!, sections));
      if (invalid) return invalid;
      // Taiga ignores a milestone that differs from the parent story's (live probe, Issue #67): refuse instead of lying.
      if (params.user_story !== undefined && params.milestone !== undefined) {
        const story = (await client.get(`/userstories/${params.user_story}`)) as { milestone?: number | null };
        if ((story.milestone ?? null) !== params.milestone) {
          return sprintConflict(params.milestone, params.user_story, story.milestone);
        }
      }
      const body = { ...params, description: await canonicalizeText(params.description, projectResolver(client, params.project), projectTypeResolver(client, params.project)) };
      const data = await withUuid(client, "task", await client.post("/tasks", body));
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_tasks_get",
    "Get a task by ID. neighbors are the Tasks above and below it on screen (Taskboard cell; Story page outside a Sprint).",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      const data = await withScreenNeighbors(client, await client.get(`/tasks/${id}`));
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_tasks_get_by_ref",
    "Get a task by ref and project. neighbors are the Tasks above and below it on screen (Taskboard cell; Story page outside a Sprint).",
    {
      ref: z.number().describe("Task ref number"),
      project: z.number().describe("Project ID"),
    },
    async (params) => {
      const data = await withScreenNeighbors(client, await client.get("/tasks/by_ref", params as Record<string, unknown>));
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_tasks_update",
    "Update a task (partial).",
    {
      id: z.number().describe("Task ID"),
      subject: z.string().optional(),
      description: descriptionField("Send it only to change it; the new text is checked as a whole.", sections).optional(),
      assigned_to: z.number().optional(),
      status: z.number().optional(),
      milestone: z.number().optional().describe("Sprint ID, standalone tasks only. A task linked to a user story inherits the story's Sprint: a different value is rejected"),
      user_story: z.number().optional(),
      tags: z.array(z.string()).optional(),
      is_blocked: z.boolean().optional(),
      blocked_note: z.string().optional(),
      is_closed: z.boolean().optional(),
      is_iocaine: z.boolean().optional(),
      taskboard_order: z.number().optional().describe("Position in the taskboard column"),
      version: z.number().describe("Current version for conflict check"),
    },
    async ({ id, ...body }) => {
      if (body.description !== undefined) {
        const invalid = badDescription("task", body.description, await contractIn(projectContracts, "task", async () => ((await client.get(`/tasks/${id}`)) as { project: number }).project, sections));
        if (invalid) return invalid;
      }
      // Same contract as create (Issue #67, #190): Taiga silently ignores a milestone that differs from the linked story's.
      if (body.milestone !== undefined) {
        const storyId = body.user_story ?? ((await client.get(`/tasks/${id}`)) as { user_story?: number | null }).user_story;
        if (storyId != null) {
          const story = (await client.get(`/userstories/${storyId}`)) as { milestone?: number | null };
          if ((story.milestone ?? null) !== body.milestone) {
            return sprintConflict(body.milestone, storyId, story.milestone);
          }
        }
      }
      if (body.description !== undefined) {
        const current = (await client.get(`/tasks/${id}`)) as { project: number };
        body.description = await canonicalizeText(body.description, projectResolver(client, current.project), projectTypeResolver(client, current.project));
      }
      const data = await client.patch(`/tasks/${id}`, body);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_tasks_move_to_story",
    "Move existing Tasks to another Story in the same project and Sprint. The move changes only the Story association; every Task keeps its status and Sprint. Task refs and the destination Story ref are preflighted as a group, then each move is verified after the write.",
    {
      project: z.number().describe("Project ID"),
      task_refs: z.array(z.number().int()).min(1).describe("Task refs to move"),
      user_story_ref: z.number().int().describe("Destination Story ref"),
    },
    async ({ project, task_refs, user_story_ref }) => {
      const refuse = (text: string) => ({ isError: true as const, content: [{ type: "text" as const, text }] });
      if (new Set(task_refs).size !== task_refs.length) return refuse("Task refs must be unique.");

      type Task = { id: number; ref: number; project: number; user_story: number | null; status: number; milestone: number | null; version: number };
      type Story = { id: number; ref: number; project: number; milestone: number | null };
      const destination = (await client.get("/userstories/by_ref", { ref: user_story_ref, project })) as Story;
      if (destination.project !== project || destination.ref !== user_story_ref) return refuse("Destination Story does not belong to this project.");

      const tasks = await Promise.all(task_refs.map(async (ref) => (await client.get("/tasks/by_ref", { ref, project })) as Task));
      for (const task of tasks) {
        if (task.project !== project) return refuse(`Task #${task.ref} does not belong to this project.`);
        if ((task.milestone ?? null) !== (destination.milestone ?? null)) {
          return refuse(`Task #${task.ref} and Story #${user_story_ref} are in different Sprints; no Tasks were moved.`);
        }
      }

      const moved: { ref: number; from_story: number | null; to_story: number }[] = [];
      const unchanged: number[] = [];
      for (const task of tasks) {
        if (task.user_story === destination.id) {
          unchanged.push(task.ref);
          continue;
        }
        try {
          await client.patch(`/tasks/${task.id}`, { user_story: destination.id, version: task.version });
        } catch (error) {
          const current = (await client.get(`/tasks/${task.id}`)) as Task;
          if (current.user_story !== destination.id || current.status !== task.status || (current.milestone ?? null) !== (task.milestone ?? null)) {
            return refuse(`Move stopped at Task #${task.ref}; completed moves: ${moved.map((item) => `#${item.ref}`).join(", ") || "none"}. ${error instanceof Error ? error.message : String(error)}`);
          }
        }
        const current = (await client.get(`/tasks/${task.id}`)) as Task;
        if (current.user_story !== destination.id || current.status !== task.status || (current.milestone ?? null) !== (task.milestone ?? null)) {
          return refuse(`Task #${task.ref} did not move cleanly; completed moves: ${moved.map((item) => `#${item.ref}`).join(", ") || "none"}.`);
        }
        moved.push({ ref: task.ref, from_story: task.user_story, to_story: destination.id });
      }
      return { content: [{ type: "text" as const, text: JSON.stringify({ project, destination_story_ref: user_story_ref, moved, unchanged }) }] };
    },
  );

  server.tool(
    "taiga_tasks_delete",
    "Delete a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      await client.delete(`/tasks/${id}`);
      return { content: [{ type: "text" as const, text: "Task deleted." }] };
    },
  );

  // This Taiga deployment rejects [[id, order]] pairs with 400 and wants [{task_id, order}] objects,
  // so the pairs the other bulk-order tools take are converted here, keeping the caller's sequence.
  const bulkTaskOrder = (name: string, endpoint: string, description: string, extra: z.ZodRawShape) => {
    server.tool(
      name,
      description,
      {
        project_id: z.number().describe("Project ID"),
        bulk_tasks: z.array(z.array(z.number())).describe("Array of [task_id, order] pairs"),
        user_story_id: z.number().optional().describe("User Story ID"),
        ...extra,
      },
      async ({ bulk_tasks, ...rest }: { bulk_tasks: number[][] } & Record<string, unknown>) => {
        const data = await client.post(`/tasks/${endpoint}`, {
          ...rest,
          bulk_tasks: bulk_tasks.map(([task_id, order]) => ({ task_id, order })),
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(data) }] };
      },
    );
  };
  bulkTaskOrder(
    "taiga_tasks_bulk_update_taskboard_order",
    "bulk_update_taskboard_order",
    "Raw write of Taskboard positions. To move a Task use taiga_move, which keeps the Taskboard and the Story page in the same order.",
    { status_id: z.number().optional(), milestone_id: z.number().optional() },
  );

  server.tool(
    "taiga_tasks_bulk_create",
    "Not available: Taiga bulk creation carries subjects only and every Task needs a description. Use taiga_tasks_create.",
    {
      project_id: z.number().describe("Project ID"),
      bulk_tasks: z.string().describe("Newline-separated task subjects"),
      us_id: z.number().optional().describe("User Story ID"),
      sprint_id: z.number().optional().describe("Sprint/Milestone ID"),
      status_id: z.number().optional(),
    },
    async () => bulkRefused("task", "taiga_tasks_create"),
  );

  server.tool(
    "taiga_tasks_filters_data",
    "Get filters data for tasks in a project.",
    { project: z.number().describe("Project ID") },
    async (params) => {
      const data = await client.get(
        "/tasks/filters_data",
        params as Record<string, unknown>,
      );
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  // Voting
  server.tool(
    "taiga_tasks_upvote",
    "Upvote a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      await client.post(`/tasks/${id}/upvote`);
      return { content: [{ type: "text" as const, text: "Task upvoted." }] };
    },
  );

  server.tool(
    "taiga_tasks_downvote",
    "Remove vote from a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      await client.post(`/tasks/${id}/downvote`);
      return { content: [{ type: "text" as const, text: "Vote removed." }] };
    },
  );

  server.tool(
    "taiga_tasks_voters",
    "List voters of a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      const data = await client.get(`/tasks/${id}/voters`);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  // Watching
  server.tool(
    "taiga_tasks_watch",
    "Watch a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      await client.post(`/tasks/${id}/watch`);
      return {
        content: [{ type: "text" as const, text: "Now watching task." }],
      };
    },
  );

  server.tool(
    "taiga_tasks_unwatch",
    "Stop watching a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      await client.post(`/tasks/${id}/unwatch`);
      return {
        content: [{ type: "text" as const, text: "Stopped watching task." }],
      };
    },
  );

  server.tool(
    "taiga_tasks_watchers",
    "List watchers of a task.",
    { id: z.number().describe("Task ID") },
    async ({ id }) => {
      const data = await client.get(`/tasks/${id}/watchers`);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  // Attachments
  server.tool(
    "taiga_tasks_attachments_list",
    "List attachments of a task.",
    {
      project: z.number().describe("Project ID"),
      object_id: z.number().describe("Task ID"),
    },
    async (params) => {
      const data = await client.get(
        "/tasks/attachments",
        params as Record<string, unknown>,
      );
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_tasks_attachment_get",
    "Get a specific task attachment.",
    { id: z.number().describe("Attachment ID") },
    async ({ id }) => {
      const data = await client.get(`/tasks/attachments/${id}`);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );
}
