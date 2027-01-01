---
title: Story validation, corrections and closure
version: 1.1.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: engineering-workflow
authority: canonical
source_of_truth: true
rag:
  index: true
---

# Story validation, corrections and closure

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open when all child Tasks are Done or a Story-level defect is found.

## Story workflow

- Once all child Tasks are Done and integrated, check the Story's live state. Some trackers automatically move the Story to Validation when its last Task closes. If it is already in Validation, begin the Story review; otherwise use the permitted tracker transition. Do not repeat an automatic transition.
- Review the cumulative Story changes against the Story's acceptance criteria and inspect the surrounding system for regressions. The Task-level reviews and test evidence remain recorded; do not rerun those suites without a concrete reason.
- If Story validation finds a defect, move the Story back to In Progress and create a new correction Task under that Story. Run the new Task through its full Task workflow, integrate it, then repeat Story validation. Do not reopen a completed Task for a Story-level finding.
- If the Story MR was already merged/released and its umbrella branch was deleted, recreate the Story umbrella from the latest integration branch before creating the correction Task. Create the Task branch from that umbrella and continue the normal Task workflow; do not base the correction on a stale pre-merge branch.
- After a correction Task is Done and Story validation is clean, create a new Story MR if the earlier Story MR is already merged; otherwise enable auto-merge on the existing MR. Wait for the required pipeline, automatic merge, and project release/deployment gate. Follow the [[09_Temporary_Codex_Polling|temporary Codex polling rule]] when it applies; otherwise wait for the owner's result.
- If the project publishes a latest-only public snapshot or tag, verify that publication and the exposed latest tag/branch against the project release contract. A green pipeline alone does not prove the public snapshot was replaced.
- Move the Story to Done only after auto-merge and the project's required release/deployment gate are confirmed green.
- Keep unfinished Stories at the start of the project's visible execution queue and completed Stories at the end. Use the tracker's supported ordering operation, move one Story at a time, and verify its visible position after the move. Preserve the Story's completed status and project iteration/parent assignment. Never infer visual position from an internal order field or a different screen. If the tracker cannot perform or verify the move, stop and report that limitation; do not change unrelated cards.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[02_Git_and_Branches|Story and Task branch lifecycle]].
- Continue with [[03_To_Do_Planning|To Do — Planner and Blueprint handoff]].
- Continue with [[09_Temporary_Codex_Polling|Temporary Codex notification polling]].
