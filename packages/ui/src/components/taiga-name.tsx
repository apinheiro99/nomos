import { useConnectorProjects } from "../api/context.ts";

/** "Taiga: <name>": the number means nothing to a person. */
export function TaigaName({ id }: { id: string }) {
  const list = useConnectorProjects().data;
  return <>Taiga: {list ? (list.find((c) => c.id === id)?.name ?? "project no longer exists") : "…"}</>;
}
