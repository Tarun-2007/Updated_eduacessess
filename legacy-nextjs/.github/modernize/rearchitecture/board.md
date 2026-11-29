## User Input

> Implement the user's confirmed full application replacement in the current workspace `C:\Users\goran\Desktop\updated eduaccess`, using the project at `https://github.com/Tarun-2007/Eduacess_global.git` (main). User explicitly confirms they own it or have permission to reuse its code, and requests replacing the whole application with its Vite + Spring microservices architecture. User specifically selected preserving and migrating existing users, exams, attempts, and results from the current Next.js/PostgreSQL app into the new services.
>
> Known facts: current workspace is a Next.js 16/React 19/Drizzle PostgreSQL monolith, has no `.git` repository and existing user work; GitHub README describes a Vite React dashboard and Spring services (Eureka, Auth, Exam, Submission, Evaluation, API Gateway). The remote repo root has frontend `src` and backend modules for `api-gateway`, `auth-service`, `eureka-server`, `evaluation-service`, `exam-service`, and `submission-service`. It has no LICENSE file, but reuse permission is confirmed by the user. Prior turn started a minimal admin-login UX change in this Next app; because user now requests wholesale replacement, treat that as legacy source and do not spend time polishing it.
>
> Bounded objective: inspect the target repository and local schema, then execute the migration as far as safely possible in this turn. Preserve current workspace/data by staging the target app before any promotion; do not recursively delete, overwrite, or move the current app until the target is runnable and the data migration path is validated. Preserve old source if promotion occurs (e.g. move/copy only after an explicit safe plan and never delete its database). Determine target persistence schema and write a repeatable, auditable data migration that maps users/password hashes, exams/questions/options, attempts/submitted answers, evaluations/results, and roles/statuses where possible; preserve original IDs or document mapping. Do not expose credentials or assume local DB URL availability. Never fabricate successful migration evidence.
>
> Run targeted frontend/backend builds/tests available in the repository and validate service discovery/API gateway/dashboard connectivity where feasible. Document exact runtime requirements, commands, environment variables, and any blocker. If data migration cannot be run because DATABASE_URL/target database or Java toolchain/services are unavailable, leave a safe migration utility/plan and report precisely what user input is needed rather than pretending the replacement is complete. Do not expand scope to unrelated security cleanup. Avoid writing planning markdown unless needed as directly requested implementation documentation; concise README/deployment instructions are fine. Return a structured summary of changed files, validation results, what is actually running, data migration status, and blockers.

**Project started**: 2026-11-28T22:46:19Z

## Tasks

### Phase: Foundation
- ⏳ t1 [teamlead] Establish rewrite constitution and execution guardrails

### Phase: Discovery
- ⏳ t2 [architect] Analyze current app and migration boundaries [deps: t1]
- ⏳ t3 [pm] Inventory current user journeys and data-backed behaviors [deps: t1]

### Phase: Architecture & Data Design
- ⏳ t4 [dba] Model target service data and legacy migration/rollback strategy [deps: t2, t3]
- ⏳ t5 [architect] Design target microservice contracts and integration [deps: t2, t3]

### Phase: Experience & Test Design
- ⏳ t6 [ux] Map existing interaction flows onto the target dashboard [deps: t3, t5]
- ⏳ t7 [teamlead] Define test strategy for service integration and data migration [deps: t2, t3, t4, t5]

### Phase: Implementation Planning
- ⏳ t8 [teamlead] Create implementation plan and traceable work breakdown [deps: t4, t5, t6, t7]

### Phase: Plan Quality Gate
- ⏳ t9 [teamlead] Quality-gate implementation plan and traceability [deps: t7, t8]

⏳ [Execute + Validate phases — pending deep planning completion]
