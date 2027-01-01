---
title: To Do — Planner and Blueprint handoff
version: 1.2.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: engineering-workflow
authority: canonical
source_of_truth: true
rag:
  index: true
---

# To Do — Planner and Blueprint handoff

## Version history

| Version | Date | Change |
|---|---|---|
| 1.2.0 | 2027-01-01 | Make engineering research and ownership evidence explicit without query quotas |
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open when selecting a Task or preparing the To Do → In Progress handoff.

## To Do — Planner

- Start only the first eligible Task in the board's visible top-to-bottom order. If another Task is active outside To Do, do not start a later Task.
- The live board's visible top-to-bottom order is the execution order. Do not infer position from internal order fields or an API response list; confirm the card is first in the live board view before starting.
- A newer explicit owner instruction to wait, stop, or not start a named card supersedes an earlier request to continue. Keep it stopped until the owner releases it again.
- Confirm dependency gates against their current state. A completed prerequisite is satisfied; a historical dependency entry does not automatically mean a live blocker.
- Before starting the first Task, ensure its parent Story is In Progress. Use the tracker's permitted transition and required artifact; do not repeat it if the Story is already In Progress.
- Inspect the live card, comments, dependencies, repository, existing docs, source, and tests. Consult the available Knowledge Base and relevant authoritative references when they can inform architecture, implementation, or testing. If an applicable retrieval system is available, use its documented query contract and search without unsupported filters. Search broadly for existing owners and equivalent behavior before proposing new code.
- Produce the required formal Blueprint with measurable objective, exact scope, reuse/ownership evidence, file map, invariants, regression risks, named tests, commands, and acceptance traceability. Resolve blocking decisions before handoff. The Planner submits it with To Do → In Progress before execution. The owner may move the card manually at any time; that does not remove the Blueprint-before-code requirement. After a Human Decision, once the card is assigned back for planning, record the owner's answer and complete or update the Blueprint before execution.
- Reuse verified research and source evidence from this Task. Reconsult only when scope or evidence changed, evidence may be stale, or uncertainty remains; never repeat a search just to reconfirm a fact already verified.
- Meet the active template's quality gate. Do not inflate scores or hand off unresolved critical claims.
- Move the card through the tracker only after the required artifact is complete.

## Engineering evidence in the Blueprint

- Name the existing component that owns each affected rule and cite the exact source path and symbol. If a new owner or boundary is necessary, show the concrete requirement and why the existing owner cannot serve it. This is the practical gate for DRY, single ownership, SSOT, SOLID and justified architecture.
- Identify the authoritative source for each state value and the consumers or guards that read it. Include inverse operations (such as grant/revoke or create/remove), partial-failure behavior, authorization and transaction boundaries where applicable.
- For each acceptance criterion, name the smallest change, the focused proof, expected outcome and regression surface. Behavior changes need a real RED case. Pure removal needs evidence of absence plus relevant regression checks, not a fabricated failing assertion.
- Query the available Knowledge Base first and use retrieval for material design, contract, security or test uncertainty. Follow the documented tool schema; vary questions to cover distinct uncertainties, never to meet a quota. Record concise source identity and applied finding; verify external advice against the live project. RAG books are explanatory evidence, never a replacement for code, active contracts or owner decisions.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[02_Git_and_Branches|Story and Task branch lifecycle]].
- Continue with [[08_Human_Decisions_and_Gates|Human Decision, assignment and external gates]].
- Continue with [[04_In_Progress_Execution|In Progress — Executor and execution handoff]].
