---
title: NOMOS Canonical Story Task and Delivery Loop
version: 2.1.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: nomos-operations
authority: canonical
source_of_truth: true
rag:
  index: true
---

# NOMOS delivery integration

## Version history

| Version | Date | Change |
|---|---|---|
| 2.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 2.0.0 | 2027-01-01 | Align roles, evidence and navigation with the shared workflow |

## Authority and scope

The shared [[../workflow/00_Index|Task and Story workflow]] owns role responsibilities, branch lifecycle, Task/Story validation, correction routing, completion and polling. Open its index and read only the procedure matching the current question. This page owns NOMOS integration details, not a second execution sequence.

## Read the live integration contract

1. Read the governed project, active workflow version, actor directory and live card context.
2. Resolve Planner, Executor and Validator from the current state and assignment. A provider name does not determine a role.
3. Read allowed transitions and their exact typed artifact before changing status. A draft workflow is not active authority.
4. Submit governed changes through `nomos_execute_transition`. A denied move cannot be bypassed through the Connector.
5. After a notification or owner move, reread context and assignment before acting. Use [[../workflow/09_Temporary_Codex_Polling|Temporary Codex polling]] for the current notification exception.
6. Keep live backlog, branch, assignment and release state in the tracker and Git, not in this KB.

## Evidence and release

Use [[../workflow/NOMOS_Handoff_Evidence|NOMOS evidence checks]] for additional Blueprint/handoff evidence. The shared workflow governs which actor performs each step. Exact GitLab CI/CD, runner and deployment operations belong to the connected GitLab MCP documentation. Never manufacture a new commit just to close a card.

## WIP and context

`maxActiveTasks` limits active work, not integration batch size. Parallel Tasks must be independent or dependency-gated. Use the shared branch lifecycle; external prompts and notifications never replace the live card or its approved handoff.

## Related procedures

- [[05_Taiga_Dogfood_Workflow|NOMOS and Taiga integration]]
- [[../workflow/02_Git_and_Branches|Branch lifecycle]]
- [[../workflow/07_Story_Validation_and_Closure|Story validation and closure]]
