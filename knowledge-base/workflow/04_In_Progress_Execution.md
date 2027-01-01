---
title: In Progress — Executor and execution handoff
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

# In Progress — Executor and execution handoff

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open when an assigned Task is In Progress and its Blueprint is approved.

## In Progress — Executor

- Follow the approved plan. Do not redo discovery or expand scope. Stop and return a concrete blocker if the plan has a contradiction or a missing fact that could force rework.
- For code, use RED → GREEN → REFACTOR. RED must demonstrate the real missing behavior or defect, never a manufactured failure.
- Every implementation Task adds or updates a test for the behavior it implements. Choose the test level that matches the contract: unit/contract tests for isolated logic, and real end-to-end coverage for user-visible or integrated workflows.
- End-to-end tests must exercise the real product path with real dependencies, as a user would. For UI behavior, automate the browser and interact through visible controls (click/type/select/submit), then assert the visible result and relevant persisted/backend outcome. An HTTP smoke check or direct API call does not replace browser interaction coverage for a UI workflow.
- A test harness may create a disposable fixture through the real API before the browser path starts. Keep the behavior under test inside the browser: do not use direct API calls to perform or assert the UI action. The browser and fixture must be cleaned up on both success and failure.
- Do not mock product services, storage, protocols, or other dependencies in E2E tests. Use isolated disposable fixtures and real clients/services; clean them up on success and failure. Mocks remain appropriate for unit/contract tests when they isolate the behavior under test.
- Scripts may automate user steps, but must preserve the real interaction boundary. For protocol or external-service behavior, use the real client/service path under test; for browser workflows, use browser automation rather than invoking the API directly.
- Run the focused local checks named by the plan. Do not run the full suite locally when the project uses CI/CD for that gate.
- Verify that every implementation change has its corresponding new or updated test, and that E2E coverage follows the real user path without mocks or smoke-only substitutes.
- Record exact commands, results, changed paths, and limitations in the execution handoff. Do not commit or push before Validation approval.
- Move the card to Validation using the active tracker contract.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[05_E2E_Failure_Investigation|Investigate a failed E2E pipeline]].
- Continue with [[06_Task_Validation|Validation — Validator and Task integration]].
