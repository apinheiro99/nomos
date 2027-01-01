---
title: Workflow authority and engineering rules
version: 1.2.0
updated: 2027-01-01
status: active
doc_type: standard
domain: engineering-workflow
authority: canonical
source_of_truth: true
rag:
  index: true
---

# Workflow authority and engineering rules

## Version history

| Version | Date | Change |
|---|---|---|
| 1.2.0 | 2027-01-01 | Add practical checks for every Mandatory Engineering Principle and external verification references |
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Mandatory common rules for any project using parent Stories and child Tasks. The current assignment determines the actor role.

## Roles and authority

- The project owner makes product and architectural decisions. Ask only when a real blocking decision is missing; do not invent scope or change approved records.
- The current assignee performs the role required by the current workflow state: **Planner** in To Do, **Executor** in In Progress, and **Validator** in Validation. Roles come from the workflow state and assignment; they are not tied to a person, agent, or provider.
- The owner may move a card to any state and assign it to anyone, manually or through the tracker. This procedure governs the assignee's work; it does not restrict the owner. After an owner move, reread the card and act according to its current state and assignment.
- Keep this as a pair workflow. Raise evidence-based concerns and record durable process lessons in this document and the project's canonical working agreement.

## Engineering constraints

- Apply **all** Mandatory Engineering Principles in the shared agent instructions during planning, implementation, review and delivery. A role handoff or a small task does not waive them. Apply each where technically relevant; justify and obtain owner approval for a material exception. Use the following checks to turn the principles into reviewable evidence:

| Principle | Check in the current change |
|---|---|
| KISS and YAGNI | Is every added path, dependency and abstraction needed by an approved acceptance criterion? |
| SOLID and object-oriented design | Does the responsible component have cohesive behavior and a justified extension boundary? Use interfaces, composition or inheritance only when they clarify a real variation. |
| DRY and single ownership | Is there one implementation of each business rule, with existing owners reused rather than copied? |
| SSOT | Which source owns each fact or state? Do readers derive it there instead of storing a second authoritative copy? |
| TDD | For changed behavior, did the test fail for the actual missing behavior before production code, then pass and remain green through refactoring? |
| Agile | Is the change small, independently verifiable and bounded by the current card? |
| Hexagonal architecture, separation of concerns and contract-driven design | Are domain rules isolated from transport, storage and external service details where a real boundary needs it? Are inputs, outputs and failure cases explicit? |
| ACID | Where a change spans transactional state, can partial success leave inconsistent data? Is rollback or atomicity verified where required? |
| Technology governance, clean code and refactoring | Does the change reuse the approved stack and existing code, with no hardcoded operational configuration, dead path or speculative fallback? |
| Security by design and fail-fast/fail-closed | Are trust boundaries, authorization, input validation and secret handling checked? Does an unsafe or unauthorized failure reject the action explicitly? |
| RAG-driven and evidence-based engineering | Did the role consult relevant indexed knowledge and authoritative sources, verify claims in the current product, and avoid unsupported assumptions or fixed query quotas? |
| Validation, architecture governance and housekeeping | Do focused tests and review cover acceptance, failures and regressions? Was significant architecture approved, and were temporary artifacts removed? |

For pure removal, verify that the retired behavior is absent and its inverse and relevant readers still work. Do not manufacture a failing test for an operation with no remaining behavior. The Executor's focused test evidence and the Validator's independent review follow the stage pages; a passing local check does not prove deployment.
- Use existing components and the approved technology stack. Every responsibility has one canonical owner. Do not add speculative abstractions, dependencies, fallback paths, or architecture.
- Respect access boundaries. Never create credentials, keys, or remote access, bypass authorization, or modify external systems without explicit owner authorization.
- Keep user-facing updates concise and state the current card, branch, evidence, and stop condition.

## Evidence behind these checks

- Martin Fowler's [Test-Driven Development](https://martinfowler.com/bliki/TestDrivenDevelopment.html) describes selecting the next behavior test, making it fail, implementing enough to pass, then refactoring. The project rule requires the failure to represent the actual missing behavior.
- [NIST SSDF SP 800-218](https://csrc.nist.gov/Pubs/sp/800/218/Final) treats security practices as part of the software lifecycle and calls for practices appropriate to the actual risk and context. The project's access and fail-closed rules remain authoritative.
- The available RAG books add design and test rationale; they do not state the project's live contracts. Query them for an actual uncertainty and validate the result in source and active workflow.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
