---
title: Human Decision, assignment and external gates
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

# Human Decision, assignment and external gates

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Open before requesting a human decision, after an owner move, or when WIP or an external gate blocks work.

## Human decisions and external gates

- When a blocking decision is missing, stop the affected planning or implementation work and move the card to Human Decision through the connected tracker workflow. Ask the owner directly in chat, with the exact decision and concise options when useful. Human Decision may assign the card to the Product Owner, which prevents the current assignee from commenting or transitioning it. Tell the owner the recommended next state; To Do is usually best when the decision changes planning. This is guidance only: the owner may move the card to any state or assign it to anyone, manually or through the tracker. Never tell the owner a move is forbidden or require a tracker workflow change.
- If the tracker denies starting a later Task because the active-work limit is full, preserve the denial and its named blocker. Do not move another card to Human Decision or another state just to free capacity; that state may still count as active. State the exact owner decision needed, then reread live state after the owner acts.
- After the owner moves or reassigns the card, reread its live state and assignment. If it is assigned back to the current role, record the owner's chat decision in a card comment, clearly attributed as an owner decision reported in chat rather than pretending the owner authored it. Then continue the work required by the live state. A Blueprint must be completed before implementation begins, even if the owner manually moved the card to In Progress. If the owner assigned it to someone else, stop acting on it. Do not attempt a comment while it is assigned to the Product Owner; the connected tracker may reject it.
- Use the project's connected tracker integration for state and ordering changes. Read available transitions and artifact requirements before each move; never patch tracker state through an unrelated API.
- When CI or deployment evidence is owner-controlled, leave a concise visible status such as `Waiting for Task pipeline <id> on <branch> at <SHA>`. Verify a reported green pipeline is for the relevant branch and commit before treating it as evidence; a green pipeline on an integration branch does not validate an unpushed Task diff. Follow the [[09_Temporary_Codex_Polling|temporary Codex polling rule]] when it applies. Otherwise wait for the owner's result; do not create background watchers or claim success from a local check.
- For a failed pipeline, inspect its artifact summary first, identify the confirmed failure, preserve test intent, run only relevant local checks, and wait at the next owner gate.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[03_To_Do_Planning|To Do — Planner and Blueprint handoff]].
- Continue with [[09_Temporary_Codex_Polling|Temporary Codex notification polling]].
