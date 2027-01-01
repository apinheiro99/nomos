---
title: NOMOS Taiga Dogfood Workflow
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

# NOMOS Taiga Dogfood Workflow

## Version history

| Version | Date | Change |
|---|---|---|
| 2.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 2.0.0 | 2027-01-01 | Align roles, evidence and navigation with the shared workflow |

## Purpose

Describe how the NOMOS project is actually operated in Taiga. This is an operating procedure, not a replacement for live state: always read the active WorkflowVersion and current card before acting.

## Live authority and roles

Taiga holds live state, visual order and assignee. Read the active NOMOS workflow and `nomos_list_actors` for current permissions, state mapping, WIP limits and assignments. Never use a version, actor name or template version copied into documentation as live authority.

The shared [[../workflow/00_Index|Task and Story workflow]] defines Planner, Executor and Validator. Before each move, read `nomos_get_task_context` and `nomos_get_transitions`; submit the required artifact through `nomos_execute_transition`. After effects change the assignee, only the new assignee continues. A denied move cannot be bypassed with direct Taiga status mutation.

## Request and Human Decision

`Request` is an operational question between project actors, not a Product Owner decision. It carries a typed Workflow Request and returns to implementation through the workflow contract.

`Human Decision` is reserved for a genuine Product Owner decision. It must not be used for missing engineering discovery, ordinary implementation questions, or validation defects.

## Selection and WIP

`nomos_next_work_item` reads the live Taiga order. Selection and active-work limits come from the active workflow; verify the visible board order before starting. Selection is not a reservation: re-read immediately before transition.

## Creating cards

Before creating a Story or Task, read `nomos_get_card_contract` for the current required sections, field rules and author instructions.

Use the Taiga Connector creation tools for supported card creation. Creation and assignment rules are enforced by the current Connector/NOMOS contracts; do not invent a second Markdown backlog.

## What to read before acting

1. `nomos_get_project` — project binding and live Connector statuses.
2. `nomos_get_workflow` for the **active** version — actual rules/settings/artifacts.
3. `nomos_get_task_context` — card, live state, owner, current round and required next artifacts.
4. `nomos_get_transitions` — allowed destinations and exact artifact contract.
5. `nomos_next_work_item` — only when selecting new work.
6. Git/source/tests — when the requested action depends on implementation evidence.

## Notifications

Notifications are pointers, never instructions. After a wake, read the pending notifications, re-read the Task context and live Taiga state, act only from that authoritative state, then mark consumed pointers with `nomos_read_notifications`.

Use [[../workflow/09_Temporary_Codex_Polling|Temporary Codex polling]] while direct notifications to Codex are unavailable. Read current runtime and cards for product gaps; do not store an assumed backlog here.

## Source-control boundary

This KB defines NOMOS/Taiga operation. Detailed GitLab CI/CD, runner, build, release, staging, publication and deployment procedures belong to the canonical GitLab MCP documentation and must not be copied here.
