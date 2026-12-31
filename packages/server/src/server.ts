import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { NomosConnector } from "./connectors/connector.js";
import { Problem } from "./problem.js";
import { registerNomosTools, toolError } from "./tools.js";
import type { UseCases } from "./use-cases.js";

type Handler = (args: Record<string, unknown>, extra: unknown) => unknown;

/** A field a tool does not have is refused: the SDK would drop it and answer success without doing what was asked. */
function refusingUnknownFields(server: McpServer): McpServer {
  const tool = (name: string, description: string, shape: z.ZodRawShape, handler: Handler) =>
    server.registerTool(name, { description, inputSchema: z.strictObject(shape) }, handler as never);
  return Object.create(server, { tool: { value: tool } }) as McpServer;
}

/** The same server for a Connector to register on, where each call asks for admission before it runs. */
function admitting(server: McpServer, connector: NomosConnector, admit: UseCases["admit"], caller?: string): McpServer {
  const tool = (name: string, description: string, schema: object, handler: Handler) =>
    server.tool(name, description, schema as never, (async (args: Record<string, unknown>, extra: unknown) => {
      const admitted = await admit(connector, name, args, caller);
      return admitted instanceof Problem ? toolError(admitted) : handler(admitted?.args ?? args, extra);
    }) as never);
  return Object.create(server, { tool: { value: tool } }) as McpServer;
}

/** `caller`: name of the agent that holds the token of this request, `agent` its id. */
export function createNomosServer(connectors: readonly NomosConnector[] = [], useCases?: UseCases, caller?: string, agent?: string): McpServer {
  const server = new McpServer({
    name: "nomos",
    version: "0.1.0",
  });

  const strict = refusingUnknownFields(server);

  strict.tool("nomos_info", "Return the NOMOS runtime identity and registered connector ids.", {}, async () => ({
    content: [{ type: "text" as const, text: JSON.stringify({ product: "NOMOS", connectors: connectors.map((connector) => connector.id) }) }],
  }));

  if (useCases) registerNomosTools(strict, useCases, caller, agent);
  for (const connector of connectors) connector.register(useCases ? admitting(strict, connector, useCases.admit, caller) : strict);
  return server;
}
