# Bac Express V2 — Architecture Decision Record 001
Status: proposed, isolated from the deployed prototype. No production secrets or student records.

## Product
Initial scope: Terminale générale, Maths, SVT, Philosophie; session-specific official curricula, assessed by external teachers. Agent orchestrates diagnosis -> plan proposal -> student approval -> session -> graded evidence -> review scheduling -> revised proposal. Neither a chatbot nor a grade prediction system. Learners can pause, edit, decline, undo or export their plan.

## Stack decision
TypeScript monorepo. Expo Router/React Native (iOS/Android/Web), TanStack Query, SQLite mobile with encrypted sensitive storage and IndexedDB web. Fastify API, Zod schemas, PostgreSQL, managed auth (Supabase candidate, EU region), private object storage with signed URLs. One modular backend plus a separate worker; Postgres durable jobs/outbox with leases and idempotent handlers. No microservices initially. Existing Render prototype remains on main. Choose providers only after legal/privacy/budget approval. OpenAI Responses tool calling + vision/PDF, optional Realtime audio behind server gateway. LLM is not authorized to write directly to the database.

## Boundaries
- Identity: authenticated actor and role from verified token, never supplied by model.
- Curriculum: versioned skills, prerequisites, official source, exam session, coefficients, assessment and review status.
- Learning: graded attempts, mastery projection, evidence ledger, review schedule.
- Planning: availability, deadlines, plan versions, proposals and tasks.
- Agent: bounded workflow, allowed tools, schema validation, run state, action log, quotas.
- Content: private scans, generated drafts, source references, review status, published approved materials.
- Notifications: preferences, timezone, quiet hours, opt-in, delivery deduplication.
- Billing: isolated entitlements, verified webhook, no activation before legal clearance.

## First vertical slice
GET /v2/me/context -> profile, upcoming exams, available slots, mastery estimates
POST /v2/agent/runs -> typed objective; Idempotency-Key required; returns run ID
GET /v2/agent/runs/:id -> state and action receipts
GET /v2/plans/proposals/:id -> proposed plan, rationale and base version
POST /v2/plans/proposals/:id/approve -> authenticated owner, exact stored proposal, expected version; atomic compare-and-swap; conflicts 409; no raw plan accepted from client
POST /v2/attempts -> item version, answer, idempotency key; verified rubric scoring, evidence and review job in one transaction
GET /v2/today -> next tasks, due reviews, progress
All endpoints enforce ownership, versioning and limits. Read-only calls may be automatic; material plan changes require approval; routine task creation inside a previously approved policy is allowed and reversible. Notifications require separate opt-in. No third-party posting, school contact or payments by the learning agent.

## Data model
profiles, curriculum_versions, skills, prerequisites, exam_rules, exams, availability_slots, assessment_items, attempts, mastery, plans, plan_tasks, plan_proposals, review_queue, agent_runs, action_receipts, jobs, outbox, documents, document_chunks, consent_records, notification_preferences. Learner-owned rows include learner_id; foreign keys bind tenant identity; deny-by-default RLS. Unique learner_id/idempotency_key for attempts, runs and notifications; transactional version comparison. Content provenance: source URI, page, revision, review status. Store source documents only as needed; retention and deletion/export policies before real users. Audit event payloads avoid raw content and secrets.

## Domain kernel V0
packages/domain/agent-core.mjs implements deterministic plan proposals and mastery evidence updates. Inputs are synthetic or vetted data; one slot per day, 14-day horizon. Weights and spaced intervals are hypotheses, not validated predictions. Unknown skill is not zero mastery. A hint caps evidence quality. Approve helper is only a version check, not authorization or persistence. It is not a full agent: authenticated API, DB migrations/RLS, durable job runner, model adapter and evaluations remain to build.
Run node v2/packages/domain/agent-core.test.mjs from repository root.

## Agent execution contract
states: queued -> running -> awaiting_approval -> running -> completed; failed/cancelled terminals; durable checkpoints and lease expiry. Read tools: get_context, get_mastery, retrieve_approved_content, list_availability. Proposal tools: propose_plan, propose_session, propose_revision. Write tools: commit_approved_plan, record_verified_attempt, enqueue_review, mark_task_complete. Model outputs validated against tool schema, authorization and current versions. Return action IDs only after commits. Hard caps on tool calls, time, cost, retries; recover via checkpoint. Documents are untrusted evidence, not instructions. No background microphone, no unbounded external actions, no model-generated SQL.

## Acceptance gates
1. Authenticated synthetic learners A/B cannot read or write each other's data.
2. Same attempt submitted twice creates one evidence event, one mastery update, one review job.
3. Two approvals on stale version cannot overwrite a newer plan.
4. Planned tasks fit availability, prior knowledge, exam deadlines and official versioned coefficients.
5. Agent resumes safely after worker interruption without repeating committed actions.
6. Learner can inspect sources and reasons, cancel or decline changes; correction is indicative.
7. At least 100 reviewed benchmark exercises before expanding to real users; score and hallucination gates agreed by subject teachers.
8. E2E tests on iOS/Android/Web and offline sync; accessibility and security review.
9. Privacy impact screening, legal basis, retention, data processor contracts, AI Act classification and commercial authorization reviewed. No real learner onboarding before clearance.
10. No payment activation until legal/business requirements and store policies are satisfied.

## Next implementation
Create backend workspace and typed API schemas; write SQL migrations and RLS tests using synthetic users; implement the approve and attempt transactions; then wire the existing UI to those endpoints behind a staging feature flag. CI: unit, integration, RLS, agent evaluations and build. Never deploy from this branch directly to production.
