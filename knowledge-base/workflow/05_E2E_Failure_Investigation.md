---
title: Investigate a failed E2E pipeline
version: 1.1.0
updated: 2027-01-01
status: active
doc_type: troubleshooting
domain: engineering-workflow
authority: canonical
source_of_truth: true
rag:
  index: true
---

# Investigate a failed E2E pipeline

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open when an E2E pipeline fails, before changing the implementation or launching another full pipeline.

## Investigating E2E failures

- When an E2E pipeline fails, inspect its artifacts, trace, logs, screenshots/video, and last successful step. Confirm the exact commit, target environment, fixture, observed result, and expected result.
- Before launching another full pipeline to diagnose the failure, reproduce the exact scenario directly in the project's authorized staging environment, when available. Inspect the live product and relevant service state/logs, and run the narrow commands needed to distinguish a product defect from test, fixture, or environment failure. Never use production as a debugging environment.
- Preserve the test's real user and integration boundary. Use disposable fixtures, protect existing data, capture original values, and guarantee cleanup on success and failure. Do not trigger destructive or real-world operations unless the approved scenario explicitly requires them.
- Record evidence and root cause before changing code or tests. Make the smallest correction, run the named focused local checks, and repeat the exact staging scenario. Only then use the full CI pipeline as the broader gate; avoid blind retries and repeated full pipelines as a diagnostic loop.
- The Planner includes the failure evidence and reproduction contract in the Blueprint. The Executor follows it. The Validator independently inspects E2E evidence and may correct a narrowly scoped test-only defect under [[06_Task_Validation|Task validation rules]].

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[03_To_Do_Planning|To Do — Planner and Blueprint handoff]].
- Continue with [[06_Task_Validation|Validation — Validator and Task integration]].
