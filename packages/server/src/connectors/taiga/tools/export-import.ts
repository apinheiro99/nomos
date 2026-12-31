import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { TaigaClient } from "../client.js";
import { HIDDEN_ORDER_KEYS } from "../sanitize.js";

export function registerExportImportTools(
  server: McpServer,
  client: TaigaClient,
) {
  server.tool(
    "taiga_project_export",
    "Export a project (returns export data or starts async export).",
    { id: z.number().describe("Project ID") },
    async ({ id }) => {
      // A dump is a backup: it keeps the positions, or an import would lose the order.
      const data = await client.getKeeping(HIDDEN_ORDER_KEYS, `/exporter/${id}`);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );

  server.tool(
    "taiga_project_import",
    "Import a project from a JSON dump.",
    {
      dump: z.string().describe("JSON string of the project export data"),
    },
    async ({ dump }) => {
      const parsed = JSON.parse(dump);
      const data = await client.post("/importer/load_dump", parsed);
      return {
        content: [
          { type: "text" as const, text: JSON.stringify(data) },
        ],
      };
    },
  );
}
