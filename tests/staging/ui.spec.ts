import { expect, test, type Page } from "@playwright/test";

// The draft of a new project becomes version 1.0.0 and is put in force.
async function publishAndActivate(page: Page) {
  await page.getByRole("button", { name: "Publish 1.0.0" }).click();
  await page.getByRole("combobox", { name: "In force" }).selectOption({ label: "v1.0.0" });
  const plan = page.getByRole("dialog");
  await plan.getByRole("button", { name: "Put in force" }).click();
  await expect(plan).toHaveCount(0);
}

test("the UI opens, the menu navigates and the version is the one of this pipeline", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Overview" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Config" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Config" })).toBeVisible();
  await expect(page.getByLabel("Server version")).toHaveText(process.env.NOMOS_EXPECTED_BUILD!);
});

// The whole path of a first project, against the disposable Taiga that this job installed (deploy/prod/compose.test-taiga.yaml).
test.describe("with a real Taiga", () => {
  // The project can be connected only once, so a second try would fail for another reason.
  test.describe.configure({ retries: 0 });

  test("Taiga is connected from Connectors, one project is imported and another is born from the template, both activated and in the history", async ({ page }) => {
    // Two projects, one of them created in Taiga: alone it takes most of the default 30 seconds.
    test.setTimeout(300_000);
    const name = `E2E ${process.env.NOMOS_E2E_PROJECT}`;
    await page.goto("/#/connectors");
    const taiga = page.getByRole("region", { name: "Connector: Taiga" });
    // Staging keeps its database, so from the second run on it is already connected.
    const change = taiga.getByRole("button", { name: "Change connection" });
    await expect(change.or(taiga.getByLabel("Address"))).toBeVisible();
    if (await change.isVisible()) await change.click();
    await taiga.getByLabel("Address").fill("http://nomos-taiga:8000");
    await taiga.getByLabel("Account").fill("nomos");
    await taiga.getByLabel("Password").fill("disposable");
    await taiga.getByRole("button", { name: "Test and save" }).click();
    await expect(taiga.getByRole("status", { name: "Connection" })).toContainText("Connected to Taiga");
    // A brand new installation is still in the first-run guide, which asks for an agent token before the first project.
    if ((await (await page.request.get("/api/v1/agents")).json() as unknown[]).length === 0) {
      const made = await page.request.post("/api/v1/agents", { data: { name: "E2E first run" }, headers: { origin: process.env.NOMOS_STAGING_URL! } });
      expect(made.ok()).toBe(true);
      await page.reload();
    }

    const watcher = await page.context().newPage();
    await watcher.goto("/#/projects");
    await page.goto("/#/projects");
    await page.getByRole("button", { name: "+ Project" }).first().click();
    const dialog = page.getByRole("dialog", { name: "New project" });
    await dialog.getByLabel("Name").fill(name);
    await dialog.getByLabel("An existing Taiga project, with its statuses").check();
    await dialog.getByLabel("Connector project").selectOption({ label: name });
    await dialog.getByRole("button", { name: "Create project" }).click();

    await expect(page.getByRole("button", { name: "Publish 1.0.0" })).toBeVisible();
    for (const status of ["New", "In progress", "Ready for test", "Closed", "Needs Info"]) await expect(page.getByRole("group", { name: status }).or(page.getByText(status, { exact: true })).first()).toBeVisible();
    await publishAndActivate(page);
    // The second page was never touched: it follows by itself.
    await expect(watcher.getByRole("listitem").filter({ hasText: name }).getByText("v1 active")).toBeVisible({ timeout: 20_000 });
    await watcher.close();
    await page.goto("/#/connectors");
    await expect(taiga.getByRole("status", { name: "Connection" })).toContainText("Connected to Taiga");

    // The project of this run, chosen by name: the one selected by default is the oldest, whose first page is no longer about activation.
    await page.getByRole("combobox", { name: "Project", exact: true }).selectOption({ label: name });
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Audit" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(name);
    await expect(page.getByText(/activated/i).first()).toBeVisible();

    // NOMOS creates this one in Taiga. Activation reads the real statuses there, so it only passes if they were all created.
    await page.goto("/#/projects");
    await page.getByRole("button", { name: "+ Project" }).first().click();
    await dialog.getByLabel("Name").fill(`${name} born`);
    await dialog.getByRole("button", { name: "Create project" }).click();
    await expect(page.getByRole("button", { name: "Publish 1.0.0" })).toBeVisible({ timeout: 60_000 });
    for (const status of ["To Do", "Request", "Validation", "Human Decision", "Cancelled"]) await expect(page.getByLabel(`State ${status}`, { exact: true })).toBeVisible();
    await publishAndActivate(page);

    // No Edit switch: the version in force is changed at once, and only Update makes it count.
    await expect(page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
    await page.getByLabel("State To Do", { exact: true }).click();
    const panel = page.getByRole("region", { name: "Inspector" });
    await panel.getByLabel("Color").fill("#123456");
    await expect(page.getByRole("button", { name: /^Publish / })).toBeEnabled();
    await page.getByRole("button", { name: "Update 1.0.0" }).click();
    await expect(page.getByText("is in force with your changes")).toBeVisible();
    await expect(page.getByRole("button", { name: "Update 1.0.0" })).toHaveCount(0);

    // A column that is gone offers the Taiga status of the same name. The draft that has one is made through the API.
    const headers = { origin: process.env.NOMOS_STAGING_URL! };
    const project = (await (await page.request.get("/api/v1/projects", { headers })).json() as { id: string; name: string }[]).find((p) => p.name === `${name} born`)!;
    const [inForce] = await (await page.request.get(`/api/v1/projects/${project.id}/workflow-versions`, { headers })).json() as { number: number; document: { states: { name: string; connectorStatus: string | null }[] } }[];
    inForce.document.states.find((st) => st.name === "To Do")!.connectorStatus = "999999999";
    const made = await page.request.post(`/api/v1/projects/${project.id}/workflow-versions`, { headers, data: { document: inForce.document, basedOn: inForce.number } });
    expect(made.ok(), await made.text()).toBe(true);
    await page.goto(`/#/workflow/${project.id}/${(await made.json() as { number: number }).number}`);
    // A hash change keeps the list the app already read: the draft made outside it needs a reload.
    await page.reload();
    await page.getByLabel("State To Do", { exact: true }).click();
    await panel.getByRole("button", { name: "Use To Do" }).click();
    await expect(panel.getByRole("button", { name: "Use To Do" })).toHaveCount(0);
    await expect(panel.getByLabel("Status in Taiga").locator("option:checked")).toHaveText("To Do");

    // Stories map to the Story statuses of Taiga.
    await page.getByRole("tab", { name: "Stories" }).click();
    await page.getByRole("button", { name: "State", exact: true }).click();
    await expect.poll(async () => panel.getByLabel("Status in Taiga").locator("option").count()).toBeGreaterThan(1);

    // Epics and Issues are edited like Tasks, with the statuses the real Taiga has for them; the draft saves by itself.
    for (const [tab, label] of [["Epics", "Epic State"], ["Issues", "Issue State"]]) {
      await page.getByRole("tab", { name: tab }).click();
      await page.getByRole("button", { name: "State", exact: true }).click();
      const status = panel.getByLabel("Status in Taiga");
      await expect.poll(async () => status.locator("option").count()).toBeGreaterThan(1);
      await status.selectOption({ index: 1 });
      const chosen = await status.inputValue();
      const stored = async () => (await (await page.request.get(`/api/v1/projects/${project.id}/workflow-versions`, { headers })).json() as { document: { states: { itemType: string; connectorStatus: string | null }[] } }[])[0].document.states.filter((st) => st.itemType === label.split(" ")[0].toLowerCase()).map((st) => st.connectorStatus);
      await expect.poll(stored).toEqual([chosen]);
    }

    // "Use in projects": a template the workflow in force asks for gets a newer version, and one click puts it there.
    const spread = `${name} spread`;
    const made2 = await page.request.post("/api/v1/templates", { headers, data: { name: spread, type: "artifact" } });
    expect(made2.status(), await made2.text()).toBe(201);
    const { id: spreadId } = await made2.json() as { id: string };
    await page.goto(`/#/workflow/${project.id}/${(inForce as unknown as { number: number }).number}`);
    // The page keeps the tab of the type last edited, and only Tasks have Transitions here.
    await page.getByRole("tab", { name: "Tasks" }).click();
    await page.getByLabel(/^Transition /).first().focus();
    await page.keyboard.press("Enter");
    const require = page.getByRole("region", { name: "Palette" }).locator("details", { has: page.locator("summary", { hasText: "Require" }) });
    await require.locator("summary").click();
    await require.getByRole("button", { name: "Template", exact: true }).click();
    await panel.getByRole("combobox", { name: "Template" }).last().selectOption({ label: spread });
    await page.getByRole("button", { name: /^Update / }).click();
    await expect(page.getByText("is in force with your changes")).toBeVisible();
    const newer = await page.request.post(`/api/v1/templates/${spreadId}/versions`, { headers, data: { baseVersion: "1.0.0", text: "**Goal**\nSay why.", requirements: { Goal: "required" } } });
    expect(newer.status(), await newer.text()).toBe(201);
    await page.goto("/#/templates");
    await page.getByRole("button", { name: spread, exact: true }).click();
    await page.getByRole("button", { name: "Use in projects" }).click();
    const use = page.getByRole("dialog", { name: new RegExp(`^Use ${spread} .* in projects$`) });
    await use.getByRole("checkbox", { name: "All" }).check();
    await use.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByText(`New workflow version in force with ${spread}`)).toBeVisible();
    await page.getByRole("button", { name: "Use in projects" }).click();
    await expect(use.getByText("already uses this version")).toHaveCount(1);
    await expect(use.getByRole("checkbox", { name: "All" })).toBeDisabled();
    await use.getByRole("button", { name: "Cancel" }).click();
    await page.goto("/#/projects");

    // Card description per project. Issues is used because no other step writes one. The library stays between pipelines.
    type Versions = { versions: { id: string; name: string; version: string }[] };
    const read = async () => (await (await page.request.get("/api/v1/templates", { headers })).json() as Versions).versions.filter((v) => v.name === "Issue description");
    if ((await read()).length === 0) expect((await page.request.post("/api/v1/templates", { headers, data: { name: "Issue description", type: "description" } })).status()).toBe(201);
    const [first] = await read();
    const base = (await read()).map((v) => v.version).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1)!;
    const next = await page.request.post(`/api/v1/templates/${first.id}/versions`, { headers, data: { baseVersion: base, text: `**Goal**\nSay why in ${name}.`, requirements: { Goal: "required" } } });
    expect(next.status(), await next.text()).toBe(201);
    const wanted = `Issue description ${(await next.json() as { version: string }).version}`;
    await page.goto("/#/templates");
    await page.reload();
    await page.getByRole("button", { name: "Issue description", exact: true }).click();
    await page.getByRole("button", { name: "Use in projects" }).click();
    const cards = page.getByRole("dialog", { name: `Use ${wanted} in projects` });
    await cards.getByRole("checkbox", { name: "All" }).check();
    await cards.getByRole("button", { name: "Apply" }).click();
    await expect(cards).toHaveCount(0, { timeout: 30_000 });
    const chooser = page.getByRole("navigation", { name: "Main" }).getByRole("combobox", { name: "Project" });
    const line = page.getByRole("region", { name: "Card description by type of item" }).getByRole("combobox", { name: "Issues" });
    const shows = async (projectName: string, text: string) => {
      await chooser.selectOption({ label: projectName });
      await expect(line.locator("option:checked")).toHaveText(text);
    };
    await shows(name, wanted);
    await shows(`${name} born`, wanted);
    await line.selectOption({ label: "None" });
    await expect(line).toHaveValue("");
    await shows(name, wanted);
    await shows(`${name} born`, "None");

    // A click on the name renames the project and links it to another Taiga project, shown by name; then both are put back.
    await page.goto("/#/projects");
    const edit = page.getByRole("dialog", { name: "Edit project" });
    const row = (project: string) => page.getByRole("main").getByRole("listitem").filter({ has: page.getByRole("link", { name: project, exact: true }) });
    const relink = async (from: string, to: string, taigaProject: string) => {
      await page.getByRole("main").getByRole("link", { name: from, exact: true }).click();
      await edit.getByLabel("Name").fill(to);
      // The one in use is marked "(current)"; the one born here belongs to another project and is not offered.
      await expect(edit.getByLabel("Taiga project").locator("option", { hasText: `${name} born` })).toHaveCount(0);
      await edit.getByLabel("Taiga project").selectOption({ label: taigaProject });
      await edit.getByRole("button", { name: "Save" }).click();
      await expect(edit).toHaveCount(0);
      await expect(row(to)).toContainText(`Taiga: ${taigaProject}`);
    };
    await relink(name, `${name} renamed`, `${name} spare`);
    await relink(`${name} renamed`, name, name);

    await page.getByRole("combobox", { name: "Project", exact: true }).selectOption({ label: name });
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Overview" }).click();
    await expect(page.getByRole("main")).toContainText(`Taiga: ${name}`);
    await expect(page.getByRole("heading", { name: "Move a Task" })).toHaveCount(0);
  });
});

// An agent of any name is notified by its token, and by nothing else. The agent and the token are thrown away at the end.
test("an agent of any name is added, given a notifier token, loses it and leaves", async ({ page, request }) => {
  const name = `XPTO ${process.env.NOMOS_E2E_PROJECT}`;
  const headers = { origin: process.env.NOMOS_STAGING_URL!, "content-type": "application/json" };
  const made = await page.request.post("/api/v1/agents", { data: { name }, headers });
  expect(made.ok()).toBe(true);
  const { id } = await made.json() as { id: string };
  try {
    await page.goto("/#/notifications");
    await expect(page.getByRole("textbox", { name: "Card moved" })).toHaveValue(/\S/);
    await expect(page.getByRole("textbox", { name: "Card waiting" })).toHaveValue(/\S/);
    const row = page.getByRole("row", { name: new RegExp(name) });
    await row.getByRole("button", { name: "Generate token" }).click();
    const token = await page.getByLabel("Notifier token", { exact: true }).inputValue();
    const inbox = () => request.get("/notifications/projects", { headers: { authorization: `Bearer ${token}` } });
    expect((await inbox()).status()).toBe(200);
    await page.getByLabel("Test to").selectOption({ label: name });
    await page.getByRole("button", { name: "Send test" }).click();
    await expect(page.getByRole("button", { name: "Test sent" })).toBeVisible();
    await row.getByRole("button", { name: "Revoke" }).click();
    await expect.poll(async () => (await inbox()).status()).toBe(401);
  } finally {
    const gone = await page.request.delete(`/api/v1/agents/${id}`, { headers });
    expect(gone.status(), await gone.text()).toBe(200);
  }
});

// One agent, one token, any number of projects: only leaving the last one revokes it.
test("an agent is in two projects with one token, and only leaving the last one revokes it", async ({ page }) => {
  const name = `XPTO two ${process.env.NOMOS_E2E_PROJECT}`;
  const headers = { origin: process.env.NOMOS_STAGING_URL!, "content-type": "application/json" };
  await page.goto("/#/notifications");
  const [first, second] = await (await page.request.get("/api/v1/projects", { headers })).json() as { id: string }[];
  const directory = async (project: string) => (await page.request.get(`/api/v1/projects/${project}/actors`, { headers })).json() as Promise<{ revision: number; actors: { id: string; account: string }[] }>;
  const actorIn = async (project: string) => { const now = await directory(project); return { actorId: now.actors.find((a) => a.account === name)!.id, revision: now.revision }; };
  const made = await page.request.post("/api/v1/agents", { data: { name, join: { projectId: first.id, revision: (await directory(first.id)).revision } }, headers });
  expect(made.ok(), await made.text()).toBe(true);
  const { id } = await made.json() as { id: string };
  try {
    await page.goto(`/#/actors/${second.id}`);
    await page.getByRole("button", { name: "+ Actor" }).click();
    const dialog = page.getByRole("dialog", { name: "Add actor" });
    await dialog.getByRole("radio", { name: "Agent" }).check();
    await dialog.getByRole("combobox", { name: "Agent", exact: true }).selectOption(name);
    await dialog.getByRole("button", { name: "Add actor" }).click();
    await page.getByRole("button", { name: `Remove ${name}` }).click();
    const confirm = page.getByRole("dialog", { name: `Remove ${name}?` });
    await expect(confirm).toContainText("leaves only this project");
    await confirm.getByRole("button", { name: "Remove actor" }).click();
    await expect(page.getByRole("button", { name: `Remove ${name}` })).toHaveCount(0);
    await page.goto(`/#/actors/${first.id}`);
    await page.getByRole("button", { name: `Remove ${name}` }).click();
    await expect(confirm).toContainText("This is the last project");
    const unsaid = await page.request.post(`/api/v1/agents/${id}/leave`, { data: { projectId: first.id, ...await actorIn(first.id) }, headers });
    expect(unsaid.status()).toBe(409);
    await confirm.getByRole("button", { name: "Remove and revoke token" }).click();
    await expect(page.getByRole("button", { name: `Remove ${name}` })).toHaveCount(0);
  } finally {
    const gone = await page.request.delete(`/api/v1/agents/${id}`, { headers });
    expect([200, 404]).toContain(gone.status());
  }
});

// A template of its own, deleted at the end: the shared card defaults are never touched.
test("a template keeps its field rules and agent instructions, and the card never gets them", async ({ page }) => {
  const headers = { origin: process.env.NOMOS_STAGING_URL! };
  const created = await page.request.post("/api/v1/templates", { headers, data: { name: `E2E ${process.env.NOMOS_E2E_PROJECT} rules`, type: "artifact" } });
  expect(created.status(), await created.text()).toBe(201);
  const { id } = await created.json() as { id: string };
  const revised = await page.request.post(`/api/v1/templates/${id}/versions`, { headers, data: { baseVersion: "1.0.0", text: "**Goal**\nSay it.", requirements: { Goal: "optional" }, agentInstructions: "E2E author only." } });
  expect(revised.status(), await revised.text()).toBe(201);
  try {
    await page.goto("/#/templates");
    await page.getByRole("button", { name: `E2E ${process.env.NOMOS_E2E_PROJECT} rules`, exact: true }).click();
    await page.locator("summary", { hasText: "Agent Instructions" }).click();
    await page.locator("summary", { hasText: "Template Settings" }).click();
    await expect(page.getByRole("combobox", { name: "Goal", exact: true })).toHaveValue("optional");
    await expect(page.getByRole("textbox", { name: "Agent Instructions" })).toHaveValue("E2E author only.");
    await page.locator("summary", { hasText: "Template Text" }).click();
    const text = page.getByRole("textbox", { name: "Text" });
    await expect(text).toBeVisible();
    await expect(text).toContainText("Say it.");
    await expect(text).not.toContainText("E2E author only.");
  } finally {
    expect((await page.request.delete(`/api/v1/templates/${id}`, { headers, data: {} })).ok()).toBe(true);
  }
});
