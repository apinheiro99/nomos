---
title: Validation — Validator and Task integration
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

# Validation — Validator and Task integration

## Version history

| Version | Date | Change |
|---|---|---|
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

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[02_Git_and_Branches|Story and Task branch lifecycle]].
- Continue with [[04_In_Progress_Execution|In Progress — Executor and execution handoff]].
- Continue with [[07_Story_Validation_and_Closure|Story validation, corrections and closure]].
- Continue with [[09_Temporary_Codex_Polling|Temporary Codex notification polling]].
