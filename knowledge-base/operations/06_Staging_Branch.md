---
title: NOMOS Staging Branch
version: 1.2.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: nomos-operations
authority: canonical
source_of_truth: true
rag:
  index: true
---

# NOMOS Staging Branch

## Version history

| Version | Date | Change |
|---|---|---|
| 1.2.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |

## Objective

Test a branch on the staging server without reaching production. Used while NOMOS is under development.

## Procedure

`staging` is a temporary pipeline target, not a development branch to merge. Its protection rule lets Maintainers push, merge and force-push, and stays in place while the branch is absent. A push to it runs the pipeline up to the staging E2E: no release tag, no GitHub publication, no production. Every other branch only validates.

1. The branch under test contains the current `main`.
2. `git push --force origin <branch>:staging`. Tests are skipped when that commit already passed.
3. A fix committed on `staging` returns to its branch by merge request, without "delete source branch", before `staging` is overwritten again.
4. After the final staging pipeline passes, confirm there is no open merge request from `staging` and no change that exists only there, then remove the branch. If a pipeline fails, keep `staging` until the cause is fixed, the fix is back on its source branch and the final pipeline passes.
   - Delete `staging` only when the existing protection and permissions allow it.
   - If protection prevents deletion, report the exact blocker to the owner. Do not remove or recreate branch protection to bypass it; changing access requires the owner's explicit authorization.
   - Verify the resulting branch state and preserve the approved protection configuration.

## Rules

- `staging` uses the same keys as `main`: review any change to `.gitlab-ci.yml`, `scripts/git-ci` or `deploy/prod` before pushing.
- The staging database is persistent. To discard a migration that will not reach `main`: run the manual job `Reset Staging`, then retry `Deploy Staging`.
