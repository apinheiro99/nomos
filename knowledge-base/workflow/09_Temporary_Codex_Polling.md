---
title: Temporary Codex notification polling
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

# Temporary Codex notification polling

## Version history

| Version | Date | Change |
|---|---|---|
| 1.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 1.0.0 | 2027-01-01 | Consolidated approved Task and Story workflow into navigable procedures |

## Scope

Temporary exception for Codex notification delivery. This page has one owner: remove or update it when direct notification delivery becomes available.

## Temporary Codex notification polling

- Until the work tracker provides direct notifications to Codex, Codex polls every two minutes for a Task returned to its assignment and for the associated pipeline result. This temporary exception applies only to Codex; ChatGPT and Claude Code already receive direct notifications.
- Remove or replace this rule when direct notifications to Codex are available. A newer explicit owner instruction to stop polling takes precedence immediately.

## Navigation

- Start with [[00_Index|Workflow entry point and decision map]].
- Applies [[01_Authority_and_Engineering|Common authority and engineering rules]].
- Continue with [[08_Human_Decisions_and_Gates|Human Decision, assignment and external gates]].
