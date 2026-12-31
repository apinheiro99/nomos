import { bump, findPill, headings, released, type Project, type TemplateVersion, type WorkflowDocument, type WorkflowVersion } from "@nomos/shared";
import { useQueries, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { keys, useApi, useProjects } from "../api/context.ts";
import { Dialog } from "../components/dialog.tsx";
import { useToast } from "../components/toast.tsx";
import { newId } from "../new-id.ts";
import { Button, messageOf } from "../components/ui.tsx";
import { applyEdit } from "../workflow/editor.ts";

/** The rules of a workflow that ask for this template, at whatever version. */
const usesOf = (doc: WorkflowDocument, template: TemplateVersion) => doc.transitions.flatMap((t) => (["guard", "effect"] as const).flatMap((kind) => t[`${kind}s`].flatMap((use) => {
  const param = findPill(use.pill, use.version)?.params.find((p) => p.kind === "artifact");
  const artifact = param && doc.artifacts.find((a) => a.id === use.params[param.name]);
  // One written only in the workflow is the library template of the same name, as attaching it says.
  const same = artifact && (artifact.templateId === undefined ? artifact.name.toLowerCase() === template.name.toLowerCase() : artifact.templateId === template.id);
  return param && same ? [{ transitionId: t.id, use, param: param.name, version: artifact.version! }] : [];
})));

/** One template version put wherever the template is used, in the chosen projects. */
export function UseInProjects({ template, onClose }: { template: TemplateVersion; onClose: () => void }) {
  const api = useApi();
  const queries = useQueryClient();
  const toast = useToast();
  const projects = useProjects().data ?? [];
  const versions = useQueries({ queries: projects.map((p) => ({ queryKey: keys.versions(p.id), queryFn: () => api.workflows.versions(p.id) })) });
  const inForce: { project: Project; version: WorkflowVersion }[] = projects.flatMap((project, i) => {
    const version = versions[i]?.data?.find((v) => v.status === "active");
    return version ? [{ project, version }] : [];
  });
  const [saving, setSaving] = useState(false);
  const rows = inForce.map(({ project, version }) => {
    const uses = usesOf(version.document, template);
    const old = uses.filter((u) => u.version !== template.version);
    const state = !uses.length ? "does not use this template" : !old.length ? "already uses this version" : `uses ${[...new Set(old.map((u) => u.version))].join(", ")}`;
    return { project, version, state, open: old.length > 0 };
  });
  const apply = async (ids: string[]) => {
    const selected = rows.filter((r) => ids.includes(r.project.id));
    setSaving(true);
    try {
      for (const { project, version } of selected) {
        const attach = { ...template, sections: headings(template.text) };
        let doc = applyEdit(version.document, { type: "attach-template", template: attach, id: newId() });
        const artifact = doc.artifacts.find((a) => a.templateId === template.id && a.version === template.version)!.id;
        for (const { transitionId, use, param } of usesOf(doc, template))
          doc = applyEdit(doc, { type: "update-pill", transitionId, id: use.id, params: { ...use.params, [param]: artifact } });
        // A new version, published and put in force: the one that was in force stays as it was.
        const all = versions[projects.indexOf(project)]!.data!;
        const draft = await api.workflows.createDraft(project.id, doc, version.number);
        const published = await api.workflows.publish(project.id, draft.number, bump(released(all)[0]?.release ?? "0.0.0", "minor"), draft.revision);
        await api.activations.activate(project.id, { version: published.number, revision: published.revision }, newId());
        await queries.invalidateQueries({ queryKey: keys.versions(project.id) });
      }
      toast(selected.length ? `New workflow version in force with ${template.name} ${template.version} in ${selected.length} ${selected.length === 1 ? "project" : "projects"}` : "Nothing to change: they already use this version");
      onClose();
    } catch (error) {
      toast(messageOf(error));
      setSaving(false);
    }
  };
  return <ProjectChoice template={template} rows={rows} note="Each chosen project gets a new workflow version, already in force." saving={saving} onApply={(ids) => void apply(ids)} onClose={onClose} />;
}

export interface Row { project: Project; open: boolean; state: string }

/** The list of projects both kinds of template are put in: those already on the version cannot be chosen. */
export function ProjectChoice({ template, rows, note, saving, onApply, onClose }: { template: TemplateVersion; rows: Row[]; note?: string; saving: boolean; onApply: (projectIds: string[]) => void; onClose: () => void }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const open = rows.filter((r) => r.open);
  const selected = open.filter((r) => chosen.includes(r.project.id)).map((r) => r.project.id);
  return (
    <Dialog title={`Use ${template.name} ${template.version} in projects`} onClose={onClose}>
      <div className="body">
        <fieldset className="stack">
          <legend>Projects</legend>
          <label className="check"><input type="checkbox" disabled={open.length === 0} checked={open.length > 0 && selected.length === open.length} onChange={(e) => setChosen(e.target.checked ? open.map((r) => r.project.id) : [])} />All</label>
          {rows.map((r) => <label key={r.project.id} className="check"><input type="checkbox" disabled={!r.open} checked={selected.includes(r.project.id)} onChange={(e) => setChosen(e.target.checked ? [...chosen, r.project.id] : chosen.filter((id) => id !== r.project.id))} />{r.project.name}<span className="muted small">{r.state}</span></label>)}
        </fieldset>
        {note && <p className="muted small">{note}</p>}
        <footer>
          <Button onClick={onClose}>Cancel</Button>
          <Button weight="primary" disabled={saving || selected.length === 0} onClick={() => onApply(selected)}>Apply</Button>
        </footer>
      </div>
    </Dialog>
  );
}
