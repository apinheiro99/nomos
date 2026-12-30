import type { ActivationPlan } from "./activation.ts";
import { diffWorkflows } from "./changes.ts";
import { STATE_COLOR, emptyWorkflow, type ItemStatuses, type WorkflowDocument, type WorkflowState, type WorkflowVersion } from "./workflow.ts";

/** What activating `version` will do, given the version in force and the statuses the Connector has now. */
export function planActivation(version: WorkflowVersion, active: WorkflowVersion | undefined, statuses: ItemStatuses = {}): ActivationPlan {
  return {
    version: version.number,
    revision: version.revision,
    replaces: active?.number ?? null,
    changes: diffWorkflows(active?.document ?? emptyWorkflow(), version.document),
    connectorWrites: version.document.states.flatMap((s) => {
      if (s.connectorStatus === null) return [`Create status "${s.name}"`];
      const name = statuses[s.itemType]?.find((x) => x.id === s.connectorStatus)?.name;
      return name === s.name ? [] : [`Rename status "${name}" to "${s.name}"`];
    }),
  };
}

/** The first draft of a project: one State per imported status, side by side, or nothing. */
export function firstWorkflow(start: "import" | "blank", statuses: ItemStatuses, newId: () => string): WorkflowDocument {
  const columns = (itemType: "task" | "story") => (statuses[itemType] ?? []).map((s, i): WorkflowState => ({
    id: newId(), itemType, name: s.name, color: STATE_COLOR, initial: i === 0, terminal: s.closed, active: false, connectorStatus: s.id, x: 40 + i * 240, y: itemType === "task" ? 160 : 600,
  }));
  // An imported project takes over the statuses it has, so it can be put in force as it is.
  const states = start === "blank" ? [] : [...columns("task"), ...columns("story")];
  return { ...emptyWorkflow(), states };
}
