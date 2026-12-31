import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { NomosConnector } from "../dist/connectors/connector.js";
import { createNomosServer } from "../dist/server.js";

test("a field a tool does not have is refused and nothing runs", async () => {
  let runs = 0;
  const connector: NomosConnector = {
    id: "probe", mutates: {}, reads: new Set(),
    register: (server) => void server.tool("probe_update", "Probe.", {}, async () => { runs += 1; return { content: [] }; }),
  };
  const [near, far] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "test", version: "1" });
  await Promise.all([createNomosServer([connector]).connect(far), client.connect(near)]);
  const refused = await client.callTool({ name: "probe_update", arguments: { sprint_order: 1 } });
  assert.equal(refused.isError, true);
  assert.match(JSON.stringify(refused.content), /sprint_order/);
  assert.equal(runs, 0);
  const info = await client.callTool({ name: "nomos_info", arguments: { extra: true } });
  assert.equal(info.isError, true);
  await client.close();
});
