import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { TaigaClient } from "../dist/connectors/taiga/client.js";
import { followKanbanOrder, followKanbanOrders } from "../dist/connectors/taiga/order-sync.js";

const realFetch = globalThis.fetch;
let writes, world;
const story = (id, o = {}) => ({ id, ref: id, project: 49, milestone: 50, status: 7, swimlane: null, sprint_order: id, backlog_order: id, kanban_order: id, ...o });

beforeEach(() => {
  writes = [];
  world = { tasks: [], stories: [], milestones: [{ id: 50, estimated_start: "2027-01-01", closed: false }] };
  globalThis.fetch = async (url, init = {}) => {
    const ok = (x) => new Response(JSON.stringify(x), { status: 200 });
    if (String(url).endsWith("/auth")) return ok({ auth_token: "t", refresh: "r" });
    const u = new URL(String(url));
    const path = u.pathname.replace(/^.*\/api\/v1/, "");
    const q = Object.fromEntries(u.searchParams);
    if (path === "/tasks") return ok(world.tasks);
    if (path === "/milestones") return ok(world.milestones.filter((m) => String(m.closed) === q.closed));
    if (path === "/userstories") return ok(world.stories.filter((s) => ["milestone", "status"].every((k) => q[k] === undefined || String(s[k]) === q[k])));
    if (path === "/userstories/bulk_update_milestone") {
      const body = JSON.parse(init.body);
      writes.push(body);
      for (const x of body.bulk_stories) world.stories.find((s) => s.id === x.us_id).sprint_order = x.order;
      return ok({});
    }
    return new Response("{}", { status: 404 });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const client = () => new TaigaClient({ url: "http://taiga.invalid", username: "u", password: "p" });
const sync = () => followKanbanOrder(client(), 49);
const written = (write) => write.bulk_stories.map((s) => s.us_id);

test("the Sprint follows the Kanban column; a second run writes nothing", async () => {
  world.stories = [story(1, { kanban_order: 3 }), story(2), story(3, { kanban_order: 1 })];
  await sync();
  assert.deepEqual(writes, [{ project_id: 49, milestone_id: 50, bulk_stories: [{ us_id: 3, order: 1 }, { us_id: 2, order: 2 }, { us_id: 1, order: 3 }] }]);
  await sync();
  assert.equal(writes.length, 1);
});

test("each status and swimlane is its own column and keeps its places in the Sprint list", async () => {
  world.stories = [story(1, { kanban_order: 2 }), story(2, { status: 8 }), story(3, { swimlane: 4 }), story(5, { kanban_order: 1 })];
  await sync();
  assert.deepEqual(written(writes[0]), [5, 2, 3, 1]);
});

test("each open Sprint is followed; a closed one is left alone", async () => {
  world.milestones = [{ id: 52, closed: false }, { id: 50, closed: false }, { id: 40, closed: true }];
  const swapped = (milestone, a, b) => [story(a, { milestone, kanban_order: 2 }), story(b, { milestone, kanban_order: 1 })];
  world.stories = [...swapped(50, 1, 2), ...swapped(52, 3, 4), ...swapped(40, 5, 6)];
  await sync();
  assert.deepEqual(writes.map((w) => [w.milestone_id, written(w)]), [[52, [4, 3]], [50, [2, 1]]]);
});

test("a Sprint whose write would move a Task is not written and is reported; the others are", async () => {
  world.milestones = [{ id: 50, closed: false }, { id: 52, closed: false }];
  world.stories = [story(1, { kanban_order: 2 }), story(2, { kanban_order: 1 }), story(3, { milestone: 52, kanban_order: 2 }), story(4, { milestone: 52, kanban_order: 1 })];
  world.tasks = [{ id: 1, user_story: 1, milestone: 51 }];
  await assert.rejects(sync(), /Sprint 50/);
  assert.deepEqual(writes.map((w) => w.milestone_id), [52]);
});

test("only governed Taiga projects are followed, and one that fails does not stop the others", async () => {
  world.stories = [story(1, { kanban_order: 2 }), story(2, { kanban_order: 1 })];
  const reports: string[] = [];
  const project = (name: string, connectorProject: string, o = {}) => ({ name, connector: "taiga", connectorProject, activeVersion: 1, ...o });
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => (String(url).includes("project=13") ? new Response("{}", { status: 500 }) : real(url, init));
  await followKanbanOrders(client(), [project("broken", "13"), project("draft", "49", { activeVersion: null }), project("good", "49")], (m) => reports.push(m));
  assert.equal(writes.length, 1);
  assert.equal(reports.length, 1);
  assert.match(reports[0], /broken/);
});
