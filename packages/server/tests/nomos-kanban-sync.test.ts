import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { TaigaClient } from "../dist/connectors/taiga/client.js";
import { followSprintOrder, followSprintOrders } from "../dist/connectors/taiga/kanban-sync.js";

const realFetch = globalThis.fetch;
let writes, world;
const story = (id, o = {}) => ({ id, ref: id, project: 49, milestone: 50, status: 7, swimlane: null, sprint_order: id, backlog_order: id, kanban_order: id, ...o });

beforeEach(() => {
  writes = [];
  world = { stories: [], milestones: [{ id: 50, estimated_start: "2027-01-01", closed: false }] };
  globalThis.fetch = async (url, init = {}) => {
    const ok = (x) => new Response(JSON.stringify(x), { status: 200 });
    if (String(url).endsWith("/auth")) return ok({ auth_token: "t", refresh: "r" });
    const u = new URL(String(url));
    const path = u.pathname.replace(/^.*\/api\/v1/, "");
    const q = Object.fromEntries(u.searchParams);
    if (path === "/milestones") return ok(world.milestones.filter((m) => String(m.closed) === q.closed));
    if (path === "/userstories") return ok(world.stories.filter((s) => ["milestone", "status"].every((k) => q[k] === undefined || String(s[k]) === q[k])));
    if (path === "/userstories/bulk_update_kanban_order") {
      const body = JSON.parse(init.body);
      writes.push(body);
      body.bulk_userstories.forEach((id, i) => { world.stories.find((s) => s.id === id).kanban_order = i + 1; });
      return ok({});
    }
    return new Response("{}", { status: 404 });
  };
});
afterEach(() => { globalThis.fetch = realFetch; });

const sync = () => followSprintOrder(new TaigaClient({ url: "http://taiga.invalid", username: "u", password: "p" }), 49);

test("the Kanban column follows the Sprint; a Story outside a Sprint keeps its place; a second run writes nothing", async () => {
  world.stories = [story(1, { sprint_order: 3 }), story(2, { milestone: null }), story(3, { sprint_order: 1 })];
  await sync();
  assert.deepEqual(writes, [{ project_id: 49, status_id: 7, bulk_userstories: [3, 2, 1] }]);
  await sync();
  assert.equal(writes.length, 1);
});

test("each status and swimlane is its own column", async () => {
  world.stories = [story(1, { sprint_order: 2 }), story(2, { sprint_order: 1, status: 8 }), story(3, { sprint_order: 1, swimlane: 4 }), story(5, { sprint_order: 1 })];
  await sync();
  assert.deepEqual(writes, [{ project_id: 49, status_id: 7, bulk_userstories: [5, 1] }]);
});

test("open Sprints follow their dates; a closed Sprint is left alone", async () => {
  world.milestones = [{ id: 52, estimated_start: "2027-02-01", closed: false }, { id: 50, estimated_start: "2027-01-01", closed: false }, { id: 40, estimated_start: "2026-01-01", closed: true }];
  world.stories = [story(1, { milestone: 52 }), story(2, { milestone: 40 }), story(3)];
  await sync();
  assert.deepEqual(writes[0].bulk_userstories, [3, 2, 1]);
});

test("only governed Taiga projects are followed, and one that fails does not stop the others", async () => {
  world.stories = [story(1, { sprint_order: 2 }), story(2, { sprint_order: 1 })];
  const reports: string[] = [];
  const project = (name: string, connectorProject: string, o = {}) => ({ name, connector: "taiga", connectorProject, activeVersion: 1, ...o });
  const real = globalThis.fetch;
  globalThis.fetch = async (url, init) => (String(url).includes("project=13") ? new Response("{}", { status: 500 }) : real(url, init));
  await followSprintOrders(new TaigaClient({ url: "http://taiga.invalid", username: "u", password: "p" }), [project("broken", "13"), project("draft", "49", { activeVersion: null }), project("good", "49")], (m) => reports.push(m));
  assert.equal(writes.length, 1);
  assert.equal(reports.length, 1);
  assert.match(reports[0], /broken/);
});
