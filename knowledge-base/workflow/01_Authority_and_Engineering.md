---
title: Workflow authority and engineering rules
version: 1.1.0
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

- Apply the project's Mandatory Engineering Principles: KISS, YAGNI, SOLID, DRY, TDD, incremental delivery, single ownership, SSOT, justified boundaries, transactional integrity where needed, security by design, evidence-based decisions, validation, architecture governance, and housekeeping.
- Use existing components and the approved technology stack. Every responsibility has one canonical owner. Do not add speculative abstractions, dependencies, fallback paths, or architecture.
- Respect access boundaries. Never create credentials, keys, or remote access, bypass authorization, or modify external systems without explicit owner authorization.
- Keep user-facing updates concise and state the current card, branch, evidence, and stop condition.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
