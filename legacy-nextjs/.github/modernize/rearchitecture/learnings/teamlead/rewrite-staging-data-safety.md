# Rewrite Staging and Data Safety

For brownfield rewrites, stage the replacement separately and treat the original
workspace and database as protected migration sources until validation and approval.

## What Happened

For EduAccess task t1, the confirmed rewrite targets a Vite + React dashboard and
Spring microservices, while the existing workspace is Next.js 16/React 19 with
Drizzle and PostgreSQL. The clarification artifact requires sibling staging and
staged, schema-mapped migration; target persistence and exact runtime versions are
not yet verified. The project-specific requirement that existing tests pass also
overrides a generic task template that marks tests optional.

## Takeaway

Record source preservation, isolated staging, schema mapping, dry-run and
reconciliation checks, rollback evidence, and truthful verification as hard
execution gates. Keep repository-pinned target versions explicitly unresolved
until the target manifests are inspected; do not infer them from the source app.

## History

- 2026-11-29 (EduAccess/t1): initial
