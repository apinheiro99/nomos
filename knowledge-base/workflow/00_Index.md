---
title: Task and Story Workflow — navigation and decisions
version: 1.1.0
updated: 2027-01-01
status: active
doc_type: index
domain: engineering-workflow
authority: supporting
source_of_truth: false
rag:
  index: false
---

# Task and Story Workflow — navigation and decisions

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope and authority

This reusable procedure defines a board-driven workflow for projects that use parent Stories and child Tasks. Adapt tracker integrations, branch names, CI, and deployment targets to each project's approved setup. The live work item and its active transition contract are authoritative for task-specific requirements. Record project exceptions in the project's working agreement; do not silently skip a gate.

These procedures apply across projects. Read the common rules once at session start, then only the page matching the current state or question. The project working agreement supplies approved integration details; it must not silently replace these gates.

## Choose the current situation

| Situation or question | Read |
|---|---|
| Starting a session; who may act? | [[01_Authority_and_Engineering|Workflow authority and engineering rules]] |
| Creating, committing, integrating or deleting branches | [[02_Git_and_Branches|Story and Task branch lifecycle]] |
| Task is To Do; prepare Blueprint or start work | [[03_To_Do_Planning|To Do — Planner and Blueprint handoff]] |
| Task is In Progress; implement or prepare handoff | [[04_In_Progress_Execution|In Progress — Executor and execution handoff]] |
| E2E pipeline failed; reproduce and diagnose | [[05_E2E_Failure_Investigation|Investigate a failed E2E pipeline]] |
| Task returned to Validation; review, correct or integrate | [[06_Task_Validation|Validation — Validator and Task integration]] |
| All Tasks Done; Story review, correction Task or closure | [[07_Story_Validation_and_Closure|Story validation, corrections and closure]] |
| To Do → Human Decision; WIP blocked; owner moved a card | [[08_Human_Decisions_and_Gates|Human Decision, assignment and external gates]] |
| Codex waiting for assignment or CI notification | [[09_Temporary_Codex_Polling|Temporary Codex notification polling]] |

## Consult through MCP

Use the connected GitLab MCP `get_file_contents` tool with `project_id: "nomos/nomos"`, `ref: "main"`, and `file_path: "knowledge-base/workflow/00_Index.md"`. Follow only the linked relative Markdown path needed for the question, resolving it against this directory. `get_repository_tree` can list this directory. For a pending documentation MR, use its source branch as `ref` explicitly; it is not the published procedure yet.

This uses the repository Knowledge Base through the existing GitLab MCP. The `mcp_documentation` tool reads GitLab MCP's own bundled documentation; project documentation is read with `get_file_contents`. No new endpoint, credentials, or publishing tool is required. Local agents edit these Markdown files and publish changes through the repository MR flow.

## Framework

Maintained according to [[../00_Framework_Doc/01_Knowledge_Base_Engineering_Framework|Knowledge Base Engineering Framework]]. Each procedure owns its rules; this index selects the page instead of duplicating the workflow.

## NOMOS integration references

The general procedures above apply to every project. Only when using NOMOS, consult [[NOMOS_Governance|Governed transitions and admission]] for tool boundaries and [[NOMOS_Handoff_Evidence|Blueprint and validation evidence]] for project evidence checks. These references do not define a second role assignment or execution sequence.
