---
title: NOMOS Knowledge Base
version: 1.3.0
updated: 2027-01-01
status: active
doc_type: index
domain: nomos
authority: supporting
source_of_truth: false
rag:
  index: false
---

# NOMOS Knowledge Base

## Version history

| Version | Date | Change |
|---|---|---|
| 1.3.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |

## Purpose

This Knowledge Base is the operational entry point for a human or agent starting with no chat history. It explains **how to operate NOMOS correctly**, where authority lives, how governed Taiga transitions work, how work moves through Story/Task and integrates with GitLab, and how to recover context without relying on memory.

The KB contains durable operational knowledge. **Live work state never belongs here.**

## Authority

1. **Taiga through NOMOS** — live Story/Task state, order, assignment, artifacts, active workflow and governed transitions.
2. **`docs/architecture.md`** — canonical architecture and durable technical invariants.
3. **This Knowledge Base** — canonical reusable operating procedures, current access limitations, and temporary workarounds.
4. Chat/memory — convenience only; never authority.

## General workflow for every project

Use [[workflow/00_Index|Task and Story workflow — navigate by state or question]] before acting. Roles and execution gates are defined there; the pages below describe NOMOS integration details.

## Start here

1. [[operations/00_Current_Access_and_Workarounds|Current access and transitional workarounds]]
2. [[operations/01_Agent_Startup_and_Context_Recovery|Agent startup and context recovery]]
3. [[operations/05_Taiga_Dogfood_Workflow|Taiga dogfood workflow]]
4. [[operations/02_Canonical_Delivery_Loop|Canonical delivery loop]]
   - [[operations/06_Staging_Branch|Staging branch]]
5. [[workflow/00_Index|Workflow — general steps and NOMOS integration references]]
7. [[mcp/01_NOMOS_MCP_Operational_Reference|NOMOS MCP operational reference]]
   - [[mcp/02_Connecting_NOMOS_MCP|Connect Codex, Claude Code, or ChatGPT to NOMOS MCP]]
8. [[operations/03_RAG_Research_Procedure|RAG research procedure]]
9. [[operations/04_Taiga_Webhook_Observation|Taiga webhook observation]]

## Framework

The documentation itself is governed by [[00_Framework_Doc/01_Knowledge_Base_Engineering_Framework|Knowledge Base Engineering Framework]]. Use the framework and template before adding or restructuring content.

## Critical rule

> **Read live state before acting. Never reconstruct current work from chat, memory, a stale Markdown status, or a notification payload.**
