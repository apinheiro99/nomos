# Task and Story Workflow

This reusable procedure defines a board-driven workflow for projects that use parent Stories and child Tasks. Adapt tracker integrations, branch names, CI, and deployment targets to each project's approved setup. The live work item and its active transition contract are authoritative for task-specific requirements. Record project exceptions in the project's working agreement; do not silently skip a gate.

## Roles and authority

- The project owner makes product and architectural decisions. Ask only when a real blocking decision is missing; do not invent scope or change approved records.
- The current assignee performs the role required by the current workflow state: **Planner** in To Do, **Executor** in In Progress, and **Validator** in Validation. Roles come from the workflow state and assignment; they are not tied to a person, agent, or provider.
- The owner may move a card to any state and assign it to anyone, manually or through the tracker. This procedure governs the assignee's work; it does not restrict the owner. After an owner move, reread the card and act according to its current state and assignment.
- Keep this as a pair workflow. Raise evidence-based concerns and record durable process lessons in this document and the project's canonical working agreement.

## Git and branch lifecycle

1. Check the branch and working tree before work. Treat pre-existing changes as owner changes: inspect and preserve them; never overwrite or discard them without explicit direction.
2. Read the live Task, parent Story, visible sibling order, dependencies, full comments, and transition artifacts unless the owner explicitly narrows a one-off read.
3. Use one umbrella branch per Story and one child branch per Task, unless the owner or project contract documents an exception. Create each Task branch from its Story branch.
4. After a Task branch is integrated into its Story branch, verify its commits are present, then delete the obsolete Task branch locally and remotely. Keep the Story branch.
5. Do not commit or push before the Task's code review in Validation passes. Commit and push through the local Git CLI using the repository's configured remote. Use the project's connected hosting integration to create or edit merge requests and inspect pipeline/evidence; do not use it for Git commits or pushes. Keep authorized documentation-only changes local until the next Task branch is created, then include and commit them with that Task; never create a standalone docs commit/push that triggers unnecessary CI/CD. After review, do not leave Task-scoped changes uncommitted. Preserve owner-directed carry-forwards and unrelated pre-existing work. If another concrete exception requires files to remain uncommitted, report the exact paths and reason and ask the owner how to handle them.
6. After the Story branch is merged into the project's integration branch, verify the merge and delete the obsolete Story branch locally and remotely, unless the hosting service already removed it.
7. A Task pipeline never proves that the Story or production deployment is ready.

## State workflow

### To Do — Planner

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

### In Progress — Executor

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

### Investigating E2E failures

- When an E2E pipeline fails, inspect its artifacts, trace, logs, screenshots/video, and last successful step. Confirm the exact commit, target environment, fixture, observed result, and expected result.
- Before launching another full pipeline to diagnose the failure, reproduce the exact scenario directly in the project's authorized staging environment, when available. Inspect the live product and relevant service state/logs, and run the narrow commands needed to distinguish a product defect from test, fixture, or environment failure. Never use production as a debugging environment.
- Preserve the test's real user and integration boundary. Use disposable fixtures, protect existing data, capture original values, and guarantee cleanup on success and failure. Do not trigger destructive or real-world operations unless the approved scenario explicitly requires them.
- Record evidence and root cause before changing code or tests. Make the smallest correction, run the named focused local checks, and repeat the exact staging scenario. Only then use the full CI pipeline as the broader gate; avoid blind retries and repeated full pipelines as a diagnostic loop.
- The Planner includes the failure evidence and reproduction contract in the Blueprint. The Executor follows it. The Validator independently inspects E2E evidence and may correct a narrowly scoped test-only defect under the Validation rule below.

### Temporary Codex notification polling

- Until the work tracker provides direct notifications to Codex, Codex polls every two minutes for a Task returned to its assignment and for the associated pipeline result. This temporary exception applies only to Codex; ChatGPT and Claude Code already receive direct notifications.
- Remove or replace this rule when direct notifications to Codex are available. A newer explicit owner instruction to stop polling takes precedence immediately.

### Validation — Validator

- Read the complete live card and transition history by default. Review the full Task diff against the card and plan, then inspect nearby callers, consumers, and failure paths for regressions. The Executor's test evidence is already recorded; do not rerun those tests unless the owner or active contract explicitly requires it.
- If review finds a narrowly scoped test-only correction that does not change production behavior, contracts, or acceptance scope, the Validator may fix it directly on the Task branch, run the focused check, and record the change in the handoff. For production-code defects or scope expansion, report exact evidence and return the card to In Progress with one consolidated correction plan.
- If review is clean, commit and push the Task branch to run the project's CI pipeline. Follow the temporary Codex polling rule above when it applies; otherwise wait for the owner's result.
- If the Task pipeline is green, integrate the Task branch into its Story branch, verify the commits, delete the Task branch locally and remotely, then move the Task to Done.
- If review or Task CI finds a code defect, return that Task to In Progress through the tracker with one consolidated correction plan. Do not create a Story correction Task for a defect found before Task Done.

### Story workflow

- Once all child Tasks are Done and integrated, check the Story's live state. Some trackers automatically move the Story to Validation when its last Task closes. If it is already in Validation, begin the Story review; otherwise use the permitted tracker transition. Do not repeat an automatic transition.
- Review the cumulative Story changes against the Story's acceptance criteria and inspect the surrounding system for regressions. The Task-level reviews and test evidence remain recorded; do not rerun those suites without a concrete reason.
- If Story validation finds a defect, move the Story back to In Progress and create a new correction Task under that Story. Run the new Task through its full Task workflow, integrate it, then repeat Story validation. Do not reopen a completed Task for a Story-level finding.
- If the Story MR was already merged/released and its umbrella branch was deleted, recreate the Story umbrella from the latest integration branch before creating the correction Task. Create the Task branch from that umbrella and continue the normal Task workflow; do not base the correction on a stale pre-merge branch.
- After a correction Task is Done and Story validation is clean, create a new Story MR if the earlier Story MR is already merged; otherwise enable auto-merge on the existing MR. Wait for the required pipeline, automatic merge, and project release/deployment gate. Follow the temporary Codex polling rule above when it applies; otherwise wait for the owner's result.
- If the project publishes a latest-only public snapshot or tag, verify that publication and the exposed latest tag/branch against the project release contract. A green pipeline alone does not prove the public snapshot was replaced.
- Move the Story to Done only after auto-merge and the project's required release/deployment gate are confirmed green.
- Keep unfinished Stories at the start of the project's visible execution queue and completed Stories at the end. Use the tracker's supported ordering operation, move one Story at a time, and verify its visible position after the move. Preserve the Story's completed status and project iteration/parent assignment. Never infer visual position from an internal order field or a different screen. If the tracker cannot perform or verify the move, stop and report that limitation; do not change unrelated cards.

## Human decisions and external gates

- When a blocking decision is missing, stop the affected planning or implementation work and move the card to Human Decision through the connected tracker workflow. Ask the owner directly in chat, with the exact decision and concise options when useful. Human Decision may assign the card to the Product Owner, which prevents the current assignee from commenting or transitioning it. Tell the owner the recommended next state; To Do is usually best when the decision changes planning. This is guidance only: the owner may move the card to any state or assign it to anyone, manually or through the tracker. Never tell the owner a move is forbidden or require a tracker workflow change.
- If the tracker denies starting a later Task because the active-work limit is full, preserve the denial and its named blocker. Do not move another card to Human Decision or another state just to free capacity; that state may still count as active. State the exact owner decision needed, then reread live state after the owner acts.
- After the owner moves or reassigns the card, reread its live state and assignment. If it is assigned back to the current role, record the owner's chat decision in a card comment, clearly attributed as an owner decision reported in chat rather than pretending the owner authored it. Then continue the work required by the live state. A Blueprint must be completed before implementation begins, even if the owner manually moved the card to In Progress. If the owner assigned it to someone else, stop acting on it. Do not attempt a comment while it is assigned to the Product Owner; the connected tracker may reject it.
- Use the project's connected tracker integration for state and ordering changes. Read available transitions and artifact requirements before each move; never patch tracker state through an unrelated API.
- When CI or deployment evidence is owner-controlled, leave a concise visible status such as `Waiting for Task pipeline <id> on <branch> at <SHA>`. Verify a reported green pipeline is for the relevant branch and commit before treating it as evidence; a green pipeline on an integration branch does not validate an unpushed Task diff. Follow the temporary Codex polling rule above when it applies. Otherwise wait for the owner's result; do not create background watchers or claim success from a local check.
- For a failed pipeline, inspect its artifact summary first, identify the confirmed failure, preserve test intent, run only relevant local checks, and wait at the next owner gate.

## Engineering constraints

- Apply the project's Mandatory Engineering Principles: KISS, YAGNI, SOLID, DRY, TDD, incremental delivery, single ownership, SSOT, justified boundaries, transactional integrity where needed, security by design, evidence-based decisions, validation, architecture governance, and housekeeping.
- Use existing components and the approved technology stack. Every responsibility has one canonical owner. Do not add speculative abstractions, dependencies, fallback paths, or architecture.
- Respect access boundaries. Never create credentials, keys, or remote access, bypass authorization, or modify external systems without explicit owner authorization.
- Keep user-facing updates concise and state the current card, branch, evidence, and stop condition.
