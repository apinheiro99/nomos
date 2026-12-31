import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { TaigaClient } from "../dist/connectors/taiga/client.js";

// Issue #225: the only order that matters is the one the Taiga screens show. The fake below copies what the pinned taiga-back does
// (order_by ties broken by -id; the bulk routes write exact positions; the backlog and Sprint routes also set the Sprint of the
// Stories' Tasks) and each screen sorts as the installed front end does:
// - Taskboard cell (same Story and status): taskboard_order, then us_order.   Story page Task list: us_order.
// - Sprint: sprint_order, then backlog_order, then ref.   Backlog, Kanban, Epic: their own field.
// - The list of Sprints itself has no supported order.
const realFetch = globalThis.fetch;
let requests, world, ignoreWrites, failOn;

const task = (id, user_story, status, taskboard_order, us_order, milestone = 50) => ({ id, ref: id, project: 49, user_story, status, taskboard_order, us_order, milestone });
const story = (id, o = {}) => ({ id, ref: id, project: 49, milestone: 50, status: 7, swimlane: null, version: 1, sprint_order: id, backlog_order: id, kanban_order: id, epic_order: id, ...o });

beforeEach(() => {
  requests = [];
  ignoreWrites = false;
  failOn = undefined;
  world = {
    tasks: [task(1, 100, 332, 1, 1), task(2, 100, 332, 2, 2), task(3, 100, 332, 3, 3)],
    stories: [story(11), story(12), story(13)],
    milestones: [],
  };
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).endsWith("/auth")) return new Response(JSON.stringify({ auth_token: "t", refresh: "r" }), { status: 200 });
    const u = new URL(String(url));
    const path = u.pathname.replace(/^.*\/api\/v1/, "");
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body) : undefined;
    const q = Object.fromEntries(u.searchParams);
    requests.push({ method, path, query: q, body });
    const all = new Headers(init.headers).has("x-disable-pagination");
    const ok = (x) => new Response(JSON.stringify(Array.isArray(x) && !all ? x.slice(0, 30) : x), { status: 200 });
    const list = (rows) => {
      let out = rows;
      for (const k of ["project", "milestone", "status", "user_story"]) if (q[k] !== undefined) out = out.filter((r) => String(r[k]) === q[k]);
      if (q.milestone__isnull === "true") out = out.filter((r) => r.milestone === null);
      return q.order_by ? [...out].sort((a, b) => a[q.order_by] - b[q.order_by] || b.id - a.id) : out;
    };
    const set = (rows, id, patch) => { if (!ignoreWrites) Object.assign(rows.find((r) => r.id === id), patch); };
    const one = (rows) => rows.find((r) => r.id === Number(path.split("/")[2]));
    if (method === "GET") {
      if (path === "/tasks") return ok(list(world.tasks));
      if (path.startsWith("/tasks/")) return ok(one(world.tasks));
      if (path === "/userstories") return ok(list(world.stories));
      if (path.startsWith("/userstories/")) return ok(one(world.stories));
      if (path === "/milestones") return ok(world.milestones);
      if (path.startsWith("/milestones/")) return ok(one(world.milestones));
    }
    if (path === failOn) return new Response("{}", { status: 400 });
    if (path === "/tasks/bulk_update_taskboard_order") for (const t of body.bulk_tasks) set(world.tasks, t.task_id, { taskboard_order: t.order });
    if (path === "/tasks/bulk_update_us_order") for (const t of body.bulk_tasks) set(world.tasks, t.task_id, { us_order: t.order });
    if (path === "/userstories/bulk_update_backlog_order") body.bulk_userstories.forEach((id, i) => set(world.stories, id, { backlog_order: i + 1 }));
    if (path === "/userstories/bulk_update_kanban_order") body.bulk_userstories.forEach((id, i) => set(world.stories, id, { kanban_order: i + 1 }));
    if (path === "/userstories/bulk_update_milestone") for (const s of body.bulk_stories) set(world.stories, s.us_id, { sprint_order: s.order });
    const relation = path.match(/^\/epics\/\d+\/related_userstories\/(\d+)$/);
    if (relation) set(world.stories, Number(relation[1]), { epic_order: body.order });
    const known = relation || /^\/(tasks|userstories)\/bulk_update_(taskboard|us|backlog|kanban)_order$|^\/userstories\/bulk_update_milestone$/.test(path);
    return known ? ok({}) : new Response("{}", { status: 404 });
  };
});
afterEach(() => {
  globalThis.fetch = realFetch;
});

const client = () => new TaigaClient({ url: "http://taiga.invalid", username: "u", password: "p" });
async function tools(module = "move", register = "registerMoveTools") {
  const mod = await import(`../dist/connectors/taiga/tools/${module}.js`);
  const reg = {};
  mod[register]({ tool: (name, _d, schema, handler) => { reg[name] = { schema, handler }; } }, client());
  return reg;
}
const call = async (tool, args) => tool.handler(z.object(tool.schema).parse(args), {});
const run = async (args) => call((await tools()).taiga_move, args);
const writes = () => requests.filter((r) => r.method !== "GET");
const text = (r) => JSON.parse(r.content[0].text);
const down = { kind: "task", id: 1, direction: "down" };

test("taiga_move asks only for task or story, the item and where to", async () => {
  const { schema } = (await tools()).taiga_move;
  assert.deepEqual(Object.keys(schema).sort(), ["after_id", "before_id", "direction", "id", "kind", "position"]);
  assert.deepEqual(schema.kind.options, ["task", "story"]);
});

test("task: the cell is Story and status, so up never swaps with a Task of another Story", async () => {
  world.tasks = [task(1, 100, 332, 1, 1), task(9, 200, 332, 2, 1), task(2, 100, 332, 3, 2)];
  const r = text(await run({ kind: "task", id: 2, direction: "up" }));
  assert.deepEqual(r.order, [2, 1]);
  assert.equal(r.verified, true);
});

test("task: a tie on the Taskboard is read with us_order, as the screen does", async () => {
  // Screen: 2 then 1. Both have taskboard_order 1.
  world.tasks = [task(1, 100, 332, 1, 2), task(2, 100, 332, 1, 1)];
  const noop = text(await run({ kind: "task", id: 2, direction: "up" }));
  assert.equal(noop.noop, "already_first");
  assert.deepEqual(noop.order, [2, 1]);
  assert.equal(writes().length, 0);
  assert.deepEqual(text(await run({ kind: "task", id: 1, direction: "up" })).order, [1, 2]);
});

test("task: after a move the Taskboard and the Story page show the same order, with no two Tasks on one position", async () => {
  world.tasks = [task(1, 100, 332, 1, 1), task(4, 100, 400, 1, 2), task(2, 100, 332, 2, 3), task(9, 200, 332, 2, 3)];
  const r = text(await run(down));
  assert.equal(r.verified, true);
  const at = (id) => world.tasks.find((t) => t.id === id);
  assert.ok(at(2).taskboard_order < at(1).taskboard_order, "Taskboard");
  assert.ok(at(2).us_order < at(1).us_order, "Story page");
  assert.ok(at(4).us_order > at(2).us_order && at(4).us_order < at(1).us_order, "a Task of another status keeps its place on the Story page");
  for (const key of ["taskboard_order", "us_order"]) {
    const column = world.tasks.filter((t) => key === "us_order" || t.status === 332).map((t) => t[key]);
    assert.equal(new Set(column).size, column.length, key);
  }
});

test("task: a storyless Task moves on the Taskboard and writes no Story page order", async () => {
  world.tasks = [task(1, null, 332, 1, 1), task(2, null, 332, 2, 2)];
  assert.equal(text(await run(down)).verified, true);
  assert.deepEqual(writes().map((w) => w.path), ["/tasks/bulk_update_taskboard_order"]);
});

test("task: a column longer than one Taiga page is read whole", async () => {
  world.tasks = Array.from({ length: 35 }, (_, i) => task(i + 1, 100, 332, i + 1, i + 1));
  await run({ kind: "task", id: 35, direction: "up" });
  assert.equal(writes()[0].body.bulk_tasks.length, 35);
});

test("task: a Task outside a Sprint moves in the list of its Story", async () => {
  world.tasks = [task(1, 100, 332, 1, 1, null), task(2, 100, 332, 2, 2, null)];
  const r = text(await run(down));
  assert.deepEqual([r.order, r.verified], [[2, 1], true]);
  assert.deepEqual(writes().map((w) => w.path), ["/tasks/bulk_update_us_order"]);
});

test("position is the place in the list the screen shows, starting at 1", async () => {
  assert.deepEqual(text(await run({ kind: "task", id: 3, position: 1 })).order, [3, 1, 2]);
  assert.deepEqual(text(await run({ kind: "task", id: 3, position: 3 })).order, [1, 2, 3]);
  assert.equal(text(await run({ kind: "task", id: 3, position: 3 })).noop, "already_in_place");
  assert.equal(text(await run({ kind: "task", id: 3, position: 4 })).code, "position_out_of_range");
});

test("a write the re-read does not show fails closed", async () => {
  ignoreWrites = true;
  for (const args of [down, { kind: "story", id: 13, direction: "up" }]) {
    const r = await run(args);
    assert.equal(text(r).verified, false, args.kind);
    assert.equal(r.isError, true, args.kind);
  }
});

test("task: when the Story page write fails after the Taskboard write, the answer says what each screen shows", async () => {
  world.tasks = [task(1, 100, 332, 1, 1), task(2, 100, 332, 2, 2)];
  failOn = "/tasks/bulk_update_us_order";
  const r = await run(down);
  assert.equal(r.isError, true);
  const { message, ...answer } = text(r);
  assert.ok(message);
  assert.deepEqual(answer, { moved: true, code: "write_failed", verified: false, order: [2, 1], story_page: [1, 2] });
});

test("a refused write is reported as failed, with the order still on screen", async () => {
  failOn = "/userstories/bulk_update_milestone";
  const r = await run({ kind: "story", id: 13, direction: "up" });
  assert.equal(r.isError, true);
  assert.equal(text(r).code, "write_failed");
  assert.equal(text(r).moved, false);
});

const inOrder = (key) => [...world.stories].sort((a, b) => a[key] - b[key]).map((s) => s.id);

test("story in a Sprint: one move writes the Sprint list and the Kanban column", async () => {
  world.tasks = [];
  const r = text(await run({ kind: "story", id: 13, position: 1 }));
  assert.deepEqual([r.order, r.verified], [[13, 11, 12], true]);
  assert.deepEqual(inOrder("sprint_order"), [13, 11, 12]);
  assert.deepEqual(inOrder("kanban_order"), [13, 11, 12]);
});

test("story in a Sprint: the Sprint list crosses statuses, and each Kanban column keeps only its own", async () => {
  world.tasks = [];
  world.stories = [story(11), story(12), story(13, { status: 8 }), story(14)];
  const r = text(await run({ kind: "story", id: 13, position: 1 }));
  assert.deepEqual([r.order, r.verified], [[13, 11, 12, 14], true]);
  assert.ok(!writes().some((w) => w.path === "/userstories/bulk_update_kanban_order"), "alone in its column");
});

test("story outside a Sprint: one move writes the Backlog and the Kanban column", async () => {
  world.tasks = [];
  world.stories = [11, 12, 13].map((id) => story(id, { milestone: null }));
  const r = text(await run({ kind: "story", id: 13, before_id: 12 }));
  assert.deepEqual([r.order, r.verified], [[11, 13, 12], true]);
  assert.deepEqual(inOrder("backlog_order"), [11, 13, 12]);
  assert.deepEqual(inOrder("kanban_order"), [11, 13, 12]);
});

test("story: a neighbour that only shares the Kanban column is reached there, and the Sprint follows", async () => {
  world.tasks = [];
  world.milestones = [{ id: 50 }];
  world.stories = [story(11, { milestone: null }), story(12), story(13)];
  const r = text(await run({ kind: "story", id: 13, before_id: 11 }));
  assert.deepEqual([r.order, r.verified], [[13, 11, 12], true]);
  assert.deepEqual(inOrder("kanban_order"), [13, 11, 12]);
  assert.ok(world.stories[2].sprint_order < world.stories[1].sprint_order, "Sprint");
});

test("story: another swimlane or another Sprint and column is not reachable, with zero writes", async () => {
  world.stories = [story(11), story(12, { milestone: 51, status: 8 })];
  assert.equal(text(await run({ kind: "story", id: 11, before_id: 12 })).code, "anchor_not_in_container");
  assert.equal(writes().length, 0);
});

test("a Story write that would change the Sprint of a Task is refused without writing", async () => {
  world.tasks = [task(1, 11, 332, 1, 1, 51)];
  assert.equal(text(await run({ kind: "story", id: 13, direction: "up" })).code, "would_change_a_task_sprint");
  world.stories = [story(11, { milestone: null }), story(12, { milestone: null })];
  assert.equal(text(await run({ kind: "story", id: 12, direction: "up" })).code, "would_change_a_task_sprint");
  assert.equal(writes().length, 0);
});

test("boundaries are no-ops and a wrong intent is refused, all with zero writes", async () => {
  assert.equal(text(await run({ kind: "task", id: 1, direction: "up" })).noop, "already_first");
  assert.equal(text(await run({ kind: "story", id: 13, direction: "down" })).noop, "already_last");
  assert.equal((await run({ kind: "task", id: 2 })).isError, true);
  assert.equal((await run({ kind: "task", id: 2, direction: "up", position: 1 })).isError, true);
  assert.equal(writes().length, 0);
});

test("lists come back in screen order and without internal positions", async () => {
  world.tasks = [task(1, 100, 332, 2, 1), task(2, 100, 332, 1, 2)];
  world.stories = [story(11, { sprint_order: 2, epic_order: 1, kanban_order: 2 }), story(12, { sprint_order: 1, epic_order: 2, kanban_order: 1 })];
  world.milestones = [{ id: 50, user_stories: world.stories }];
  const tasks = await tools("tasks", "registerTaskTools");
  const stories = await tools("userstories", "registerUserStoryTools");
  const milestones = await tools("milestones", "registerMilestoneTools");
  const read = async (tool, args) => {
    const out = text(await call(tool, args));
    assert.doesNotMatch(JSON.stringify(out), /_order"/);
    return (out.user_stories ?? out[0]?.user_stories ?? out).map((r) => r.id);
  };
  assert.deepEqual(await read(tasks.taiga_tasks_list, { milestone: 50 }), [2, 1], "Taskboard");
  assert.deepEqual(await read(tasks.taiga_tasks_list, { user_story: 100 }), [2, 1], "a Sprint Story follows the Taskboard");
  assert.deepEqual(await read(stories.taiga_userstories_list, { milestone: 50 }), [12, 11]);
  assert.deepEqual(await read(stories.taiga_userstories_list, { epic: 5 }), [11, 12]);
  assert.deepEqual(await read(stories.taiga_userstories_list, { project: 49, status: 7 }), [12, 11]);
  assert.deepEqual(await read(milestones.taiga_milestones_get, { id: 50 }), [12, 11]);
  assert.deepEqual(await read(milestones.taiga_milestones_list, {}), [12, 11]);
});
