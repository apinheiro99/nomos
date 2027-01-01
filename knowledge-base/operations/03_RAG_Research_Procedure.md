---
title: NOMOS RAG Research Procedure
version: 2.1.0
updated: 2027-01-01
status: active
doc_type: procedure
domain: nomos-operations
authority: canonical
source_of_truth: true
rag:
  index: true
---

# NOMOS RAG Research Procedure

## Version history

| Version | Date | Change |
|---|---|---|
| 2.1.0 | 2027-01-01 | Consolidate workflow navigation and align current operating guidance |
| 2.0.0 | 2027-01-01 | Align roles, evidence and navigation with the shared workflow |

## Objective

Use the project RAG as engineering evidence without confusing literature with NOMOS runtime truth.

## Query contract

- Formulate technical queries in **English**.
- Ask a complete conceptual question containing the **problem, expected behavior, and technical constraint**.
- Do not search primarily by internal Task IDs or isolated keywords; translate the Task into searchable engineering concepts.
- Use global search rather than restricting collections unless a task explicitly requires a narrower corpus.
- Prefer improving query quality before changing ranking/retrieval configuration.
- Use `top_k=10` as the normal operational starting point; adaptive retrieval may return fewer results.

Example:

`How should TDD verify asynchronous retry, bounded backoff and idempotency using deterministic time without flaky sleeps?`

## Mandatory research gates

The Planner researches material uncertainties before the Blueprint. The Validator reuses verified evidence and researches only unresolved review questions or stale findings. Follow [[../workflow/03_To_Do_Planning|Planning and evidence reuse]]: choose queries for the actual architecture, contract, test or failure question; do not impose an arbitrary query count or repeat verified research. Record material findings and unavailable sources honestly.

## Evidence rule

RAG provides engineering literature and rationale. NOMOS source code, active WorkflowVersion, live Taiga state, tests, and CI provide project-specific truth. Do not let a generic RAG recommendation override an explicit NOMOS contract.

## Recording findings

Record only findings that materially affect the plan, test strategy, risk, or decision. Preserve enough source identity to verify the claim. Do not dump search transcripts into canonical documentation.

## See also

- [[02_Canonical_Delivery_Loop|Canonical delivery loop]]
- [[../workflow/NOMOS_Handoff_Evidence|Handoff and validation gates]]
