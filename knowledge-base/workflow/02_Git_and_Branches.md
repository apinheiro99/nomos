---
title: Story and Task branch lifecycle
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

# Story and Task branch lifecycle

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open before creating branches, committing, integrating or deleting completed branches.

## Git and branch lifecycle

1. Check the branch and working tree before work. Treat pre-existing changes as owner changes: inspect and preserve them; never overwrite or discard them without explicit direction.
2. Read the live Task, parent Story, visible sibling order, dependencies, full comments, and transition artifacts unless the owner explicitly narrows a one-off read.
3. Use one umbrella branch per Story and one child branch per Task, unless the owner or project contract documents an exception. Create each Task branch from its Story branch.
4. After a Task branch is integrated into its Story branch, verify its commits are present, then delete the obsolete Task branch locally and remotely. Keep the Story branch.
5. Do not commit or push before the Task's code review in Validation passes. Commit and push through the local Git CLI using the repository's configured remote. Use the project's connected hosting integration to create or edit merge requests and inspect pipeline/evidence; do not use it for Git commits or pushes. Keep authorized documentation-only changes local until the next Task branch is created, then include and commit them with that Task; never create a standalone docs commit/push that triggers unnecessary CI/CD. After review, do not leave Task-scoped changes uncommitted. Preserve owner-directed carry-forwards and unrelated pre-existing work. If another concrete exception requires files to remain uncommitted, report the exact paths and reason and ask the owner how to handle them.
6. After the Story branch is merged into the project's integration branch, verify the merge and delete the obsolete Story branch locally and remotely, unless the hosting service already removed it.
7. A Task pipeline never proves that the Story or production deployment is ready.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
