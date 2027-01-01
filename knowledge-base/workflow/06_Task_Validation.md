---
title: Validation — Validator and Task integration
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

# Validation — Validator and Task integration

## Version history

| Version | Date | Change |
|---|---|---|
| 1.2.0 | 2027-01-01 | Tie independent review to engineering principles and delivery evidence |
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open when a Task returns to Validation or its CI result becomes available.

## Validation — Validator

- Read the complete live card and transition history by default. Review the full Task diff against the card and plan, then inspect nearby callers, consumers, and failure paths for regressions. The Executor's test evidence is already recorded; do not rerun those tests unless the owner or active contract explicitly requires it.
- If review finds a narrowly scoped test-only correction that does not change production behavior, contracts, or acceptance scope, the Validator may fix it directly on the Task branch, run the focused check, and record the change in the handoff. For production-code defects or scope expansion, report exact evidence and return the card to In Progress with one consolidated correction plan.
- If review is clean, commit and push the Task branch to run the project's CI pipeline. Follow the [[09_Temporary_Codex_Polling|temporary Codex polling rule]] when it applies; otherwise wait for the owner's result.
- If the Task pipeline is green, integrate the Task branch into its Story branch, verify the commits, delete the Task branch locally and remotely, then move the Task to Done.
- If review or Task CI finds a code defect, return that Task to In Progress through the tracker with one consolidated correction plan. Do not create a Story correction Task for a defect found before Task Done.

## Independent review questions

- Does the diff satisfy every acceptance criterion with evidence for the real behavior, including denied/failure and inverse paths? For a removal, is the retired contract absent from both implementation and current documentation?
- Are business rules, state and responsibility still owned in one place? Were existing components reused? Is any new dependency, abstraction, fallback or architecture justified by the approved scope?
- Do the test level and assertions match the product boundary? Check that RED was a real defect, fixtures and mocks did not replace E2E behavior, and cleanup covers success and failure. Reuse the Executor's recorded test run unless the active contract or new evidence requires another run.
- Where state or access changes, inspect authorization, input validation, transactional partial failure, secret handling and fail-closed behavior. Review callers and consumers outside the Executor's named files when the changed contract reaches them.
- Verify pipeline evidence against the exact branch and commit. Keep Task integration, Story release and production deployment as distinct gates; GitLab's [MR pipeline guidance](https://docs.gitlab.com/ci/pipelines/merge_request_pipelines/) distinguishes source-branch and merged-result pipelines.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[02_Git_and_Branches|Story and Task branch lifecycle]].
- Continue with [[04_In_Progress_Execution|In Progress — Executor and execution handoff]].
- Continue with [[07_Story_Validation_and_Closure|Story validation, corrections and closure]].
- Continue with [[09_Temporary_Codex_Polling|Temporary Codex notification polling]].
