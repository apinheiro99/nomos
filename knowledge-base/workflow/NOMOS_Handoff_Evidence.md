---
title: NOMOS Handoff and Validation Gates
version: 2.1.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: nomos-workflow
authority: canonical
source_of_truth: true
rag:
  index: true
---

# NOMOS Handoff and Validation Gates

## Version history

| Version | Date | Change |
|---|---|---|
| 2.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 2.0.0 | 2027-01-01 | Align roles and correction routing with the shared workflow |
| 1.3.0 | 2026-12-31 | Require validation claims to be checked against primary evidence |
| 1.2.0 | 2026-12-23 | Existing handoff and validation gates |

## Authority

The shared [[00_Index|Task and Story workflow]] governs actor roles, sequence and correction routing. This page adds evidence checks; its references to Planner, Executor and Validator are roles from live assignment. For narrow test-only fixes use [[06_Task_Validation|Task validation]].

## Objective

Prevent incomplete discovery from being delegated to a code executor and prevent unverified implementation from being accepted.

## Pre-handoff gate

Before To Do/Request -> In Progress, Planner must verify against the same exact base SHA:

- live Task and dependencies;
- active WorkflowVersion and destination artifact contract;
- Story/Task branch and ancestry from current `main`;
- complete relevant source/test/config path and symbol inventory;
- current behavior and expected behavior;
- consumers, dependencies, interfaces, versioned contracts, fixtures, and data;
- product/architecture decisions already resolved;
- concrete TDD RED/GREEN/REFACTOR plan and commands;
- RAG and external research evidence, following the canonical research procedure;
- unchanged boundaries and prohibited actions.

Planner authors every required non-code input before handoff: schemas, business fixtures, identifiers, configuration data, templates, decisions, and acceptance examples.

## Mandatory question

> **Will Executor need to open Request because information Planner could have discovered is missing?**

If the answer is yes, unknown, or unsupported by evidence, do not transition. Finish Planner-owned discovery first.

## Execution classification

The live assignment and Execution Type determine who performs investigation, documentation, operations or implementation. Planning belongs to the Planner; Validation and Git integration belong to the Validator. Never derive role ownership from an agent name.

## Executor tests before Validation

Who runs what:

1. The executor runs the focused tests: those of the changed files and any other it judges related. It does not run the whole suite by default. Database and browser tests use a disposable database, removed afterwards.
2. The `Focused tests` section of the Execution Handoff records what ran, the commands and the counts.
3. The Validator reviews in Validation and commits; the pipeline then runs the whole suite.

Exception, at the executor's judgment: when a change is so wide that focused runs do not pay off, the pipeline runs the tests instead, and the Handoff says so. Do not open a Request only to have a small test run.

## Validation gate

When the Executor requests Validation, the Validator independently verifies:

1. changed files and scope;
2. implementation against the Blueprint and Task contract;
3. tests and negative/regression cases;
4. no unauthorized architecture or unrelated cleanup;
5. generated artifacts/configuration where applicable;
6. branch/commit state;
7. required local evidence;
8. Story-branch CI after integration/push.

The Validator investigates concrete evidence gaps before returning work. A missing test result is not by itself a code defect: inspect existing coverage, run the relevant checks, and identify the root cause and responsibility (Planner planning, Executor implementation, or Validator validation). If production behavior, contracts or acceptance scope must change, return to In Progress with one bounded Correction Blueprint, regardless of who caused the problem. Production-code changes return to the Executor; narrowly scoped test-only corrections follow the shared Task validation rule. If a required external gate cannot run yet, record the blocker rather than inventing a defect or delegating routine test execution. The Validator obtains available evidence before routing one concrete implementation defect to the Executor.

### Verify handoff claims against primary evidence

Treat every handoff statement as a claim until its primary evidence is checked. Inspect the exact changed source and test files; verify pipeline status against the reported commit SHA and branch/ref; verify migrations by inspecting the committed up/down SQL and running the repository migration tool through up → down → up on disposable PostgreSQL. A reported rehearsal or green pipeline does not prove a different file, branch, or commit. When evidence conflicts with the handoff, record the observed fact and correct the discrepancy before transitioning.

See [[../operations/02_Canonical_Delivery_Loop|Agent responsibilities and delegation]] for the canonical division of work.

## Closing gate

Do not manufacture a new commit just to close the card. A green validated SHA remains the evidence for Validation -> Done.

## See also

- [[NOMOS_Governance|Governed transitions and admission]]
- [[../operations/02_Canonical_Delivery_Loop|Canonical delivery loop]]

## Template guidance versus authored evidence

Workflow artifact models may expose nullable `agentInstructions` from the exact pinned library template. This is guidance for the executor, not part of the transition comment or Execution Handoff. Per-section `fieldRules` enforce `required` (nonblank, not `None`), `required_allow_none` (nonblank, `None` permitted), or `optional` (omittable, nonblank when supplied). Legacy models without rules retain their prior compatibility. Validators must inspect the actual blueprint, all task comments and the complete Execution Handoff before independently auditing source, contracts, failure paths and evidence; do not rerun the executor's suites without a concrete verification need.

## One-pass blueprint quality and no-ping-pong rule

Planner owns complete discovery and handoff quality. The Blueprint must be complete enough for Executor to implement the agreed behavior in one execution pass without reopening Request for information Planner could have found, and without predictable defects being discovered only after implementation. Planner is accountable for reducing avoidable rework, not for producing a document that merely satisfies required headings.

Before handoff, Planner performs a full, adversarial, evidence-based review of the live card and comments, exact workflow/artifact contract, source and tests, runtime/configuration, related interfaces and consumers, branch/base, Story scope, RAG, and relevant authoritative external documentation. Inspect the whole relevant change surface, not just the first plausible file. Separate observed facts, reproduced causes, documented platform behavior, hypotheses, and unverified assumptions. If the environment can safely reproduce or measure the reported behavior, do so before prescribing a fix. Resolve decisions that can be resolved from evidence; identify a genuine external/product-owner blocker precisely rather than delegating discovery.

The Implementation Blueprint must provide Executor with all non-code inputs and a concrete implementation route: exact affected files/symbols/interfaces and expected behavior; invariants and explicit exclusions; normal, boundary, negative, recovery, concurrency and failure cases; focused RED/GREEN/REFACTOR tests with fixtures/doubles, assertions, commands and expected results; likely adjacent regressions and a cumulative regression matrix; documentation/runtime proof requirements; branch and evidence requirements; stop conditions. Include relevant platform lifecycle semantics from authoritative sources. Do not dictate speculative code structure where behavior is sufficient, and do not add scope without evidence. A general template remains general; task-specific detail belongs in the task's Blueprint.

Before handoff, ask: "Can Executor start and complete this implementation without asking Planner for discoverable context or missing decisions?" If no, revise the Blueprint first. Do not treat a later Request as a normal discovery phase. If genuinely new evidence changes the problem, incorporate it once in a consolidated update and state why it was not available earlier.

At Validation, the Validator independently audits the cumulative diff and exact commits against the card, Blueprint, architecture, interfaces and acceptance evidence; inspects each changed file and relevant neighboring failure paths; checks test quality, negative cases, regressions, branch ancestry and CI/runtime artifacts. Do not approve by default. Do not rerun green executor suites or GitLab checks without a concrete gap; independently run only feasible checks needed to resolve that gap. If production-code changes or scope expansion are necessary, return one Correction Blueprint containing all verified defects, exact locations, expected behavior, tests/evidence and regression coverage in one pass, then revalidate the consolidated result. If evidence is missing but obtainable, the Validator obtains it; otherwise report a specific genuine blocker. The final verdict must distinguish pass, fail and unverified gates and must cite observed evidence.
