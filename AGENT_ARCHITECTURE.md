# UTAM — Phase 1: Dynamic agent collaboration

## Scope
Preserve the existing visual theme. Three panels: agent configuration, CEO conversation, and execution/message log. No Raspberry Pi integration in phase 1.

## Lifecycle
1. User submits an objective to the CEO.
2. CEO proposes workers with unique IDs, names, roles, system prompts, task assignments and acceptance criteria.
3. UI requests provider, model and API key for each new worker. Workers remain awaiting credentials until configured. Keys are entered by the user and held in browser memory only; never include them in prompts, logs, exports or persistent storage.
4. Orchestrator calls each worker with its current system prompt, relevant Markdown knowledge, assignment and selected prior messages.
5. Workers exchange results through the orchestrator; CEO reviews and delegates revisions.
6. CEO may revise worker system prompts and Markdown knowledge, preserving version history and rollback. Changes apply on the next invocation.
7. CEO approves the deliverable against explicit acceptance criteria, or reports incomplete work when limits are reached.

## Runtime contract
Agent: id, name, role, provider, model, status, promptVersions, knowledgeVersions. Credentials are separate ephemeral state.
Task: id, objective, assignments, status, round, acceptanceCriteria, deliverable.
Events: agent_proposed, credentials_required, agent_ready, task_assigned, message, review, prompt_revised, knowledge_revised, completed, failed.
CEO outputs validated structured actions; orchestrator alone performs state changes. Workers cannot grant themselves permissions or access credentials. Treat worker output as untrusted data.
Use configurable round and request limits, cancellation, explicit errors and retry controls. Never label simulated activity as live.
Provider adapters must support system prompts and model calls. Where browser CORS prevents direct calls, a non-persisting proxy is required; disclose this before transmitting credentials.

## Acceptance tests
- CEO creates two task-specific workers and generates their prompts.
- Missing credentials pause execution until user configuration.
- Workers exchange drafts and feedback; CEO requests revisions.
- Prompt and Markdown revisions are versioned and used in subsequent calls.
- Final result or explicit incomplete status appears in execution panel.
- No keys persist after reload; no credentials appear in logs.
- Existing theme remains unchanged.

This document specifies intended behavior, not implemented functionality.
