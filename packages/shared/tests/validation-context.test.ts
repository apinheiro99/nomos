import assert from "node:assert/strict";
import test from "node:test";
import { emptyDirectory, validationContext } from "../src/index.ts";

test("validation context: the one builder reads ids from the Connector statuses and the actor directory", () => {
  const status = (id: string) => ({ id, name: id, closed: false });
  const directory = emptyDirectory();
  assert.deepEqual(validationContext(["work_item.read"], { task: [status("1")], story: [status("2")] }, directory),
    { capabilities: ["work_item.read"], statuses: { task: ["1"], story: ["2"] }, actors: directory.actors.map((a) => a.id) });
});
