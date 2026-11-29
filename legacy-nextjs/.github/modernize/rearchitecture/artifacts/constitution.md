<!--
Sync Impact Report
- Version change: none → 1.0.0 (initial constitution; no prior constitution found)
- Modified principles: none
- Added sections: migration mode; five core principles; target stack; data/security/operations constraints; execution workflow and governance
- Removed sections: none
- Templates reviewed: `skills/creating-implementation-plan/templates/plan-template.md` ✅ no change required; `skills/feature-inventory/templates/spec-template.md` ✅ no change required; `skills/creating-implementation-plan/templates/tasks-template.md` ⚠ future project tasks must override its generic optional-test guidance
- Runtime guidance: no project README found; AGENTS.md contains legacy Next.js agent guidance and is not changed by this task
- Follow-up: downstream architecture and DBA tasks must verify target-pinned versions, persistence schema, and migration/rollback details before implementation
-->

# EduAccess Rewrite Constitution

## Migration Mode

**Mode**: REWRITE

**Justification**: Rebuild the existing EduAccess application using the user-confirmed
Vite + React frontend and Spring microservices repository. Work in a separate sibling
staging directory so the current workspace and PostgreSQL data remain intact until
the replacement is runnable, migration-safe, and separately approved for promotion.

## Core Principles

### I. Preserve the Source and Stage Before Promotion

The existing application and its database are the migration source of truth. All
target-repository checkout, adaptation, builds, and tests MUST occur in the sibling
staging directory `updated eduaccess-new`. Do not delete, overwrite, move, or
destructively modify the original workspace or database. Promotion is a separate
operation and requires a documented safe plan, validated rollback, and explicit
approval. Keep a recoverable copy of legacy source and never delete its database.

### II. Preserve User-Visible Behavior, Contracts, and Data

The rewrite MUST preserve existing user journeys, routes, APIs, integrations, and
observable behavior unless an approved compatibility change is documented. The
migration scope includes users, exams, questions and options, attempts, submitted
answers, evaluations, results, and applicable roles/statuses. Preserve source IDs
where target constraints allow; otherwise maintain a durable, auditable source-to-
target ID map. Do not claim parity or migrated records without evidence.

### III. Respect the Target Service Boundaries

Use the permission-confirmed target repository and its existing frontend and
microservice boundaries as the baseline, including the API Gateway, Eureka,
Auth, Exam, Submission, and Evaluation services where present. Verify their actual
manifests and contracts before changing them. Do not introduce duplicate services,
gateways, databases, or frameworks without an evidenced requirement and approval.
Keep service addresses, ports, environment variables, and deployment wiring
consistent with their authoritative configuration.

### IV. Enforce Identity, Authorization, and Exam Integrity

Keep credentials and secrets in environment-based configuration; never commit them
or place them in source, logs, artifacts, or test output. Preserve password hashes
only when the target authentication implementation can safely verify them; never
export plaintext passwords or silently reset credentials. Enforce role and
ownership checks server-side. Exam timing and deadlines MUST be server-authoritative;
protect correct answers and unauthorized marks; prevent invalid late or duplicate
submissions; make submission behavior safe to retry.

### V. Verify Changes and Report Evidence Honestly

Changes MUST be verified by the applicable build, existing tests, and tests for
affected contracts and user journeys. The project-specific implementation plan
MUST include relevant tests: the user's requirement that existing tests pass
overrides generic task-template language that labels test tasks optional. Verify
service discovery, gateway routing, and dashboard connectivity where runnable.
Record exact commands, outcomes, unavailable prerequisites, and untested areas.
Never describe a build, runtime, migration, rollback, or performance target as
successful unless it was actually executed and its evidence was checked.

## Target Technology Stack

| Component | Target Version | Notes |
|-----------|---------------|-------|
| Frontend | Vite + React; exact versions from target repository manifests | Preserve the target repository's conventions and user-confirmed frontend choice. |
| Backend | Java + Spring microservices; exact versions from target repository manifests | Do not substitute versions or frameworks. |
| Service discovery and routing | Eureka and API Gateway as present in the target repository | Confirm actual configuration and routing contracts before relying on them. |
| Build tool | As declared by target repository manifests | Identify the exact tool and version before build or test execution. |
| Source database | PostgreSQL, as used by the existing application | Treat as source-only during staging; do not assume target storage technology. |
| Target persistence | As declared by target repository manifests and verified by DBA assessment | Schema, engine, and version remain unverified until inspected. |

## Data, Security, and Operational Constraints

- Migration MUST follow source/target schema mapping, a repeatable dry run, and
  documented reconciliation checks before any production-data write. Use an
  isolated target database for rehearsal. Do not infer database access from local
  environment files or expose connection strings, credentials, or personal data.
- Migration tooling MUST be repeatable and auditable. Record source and target
  counts, rejected or unmapped rows, ID mappings, integrity checks, and errors.
  Preserve referential integrity and explain every lossy or unsupported mapping.
  Stop without writing if preconditions or safety checks fail.
- Before promotion, define a tested rollback path that preserves the source and
  prevents divergent writes from silently losing data. A backup alone is not
  proof of a tested rollback.
- Maintain the current API and authentication semantics unless a compatibility
  change is approved. Use role-based authorization and ownership checks on every
  protected operation; do not rely on frontend hiding as access control.
- Frontend work MUST be mobile-first, target modern evergreen browsers, support
  English (en-IN) as the initial locale, and meet WCAG 2.2 AA. Use minimal local
  component state with a server-state library, following target repository
  conventions where applicable.
- Preliminary performance objectives from clarification are P95 below 500 ms
  for normal API requests, reliable exam submissions within 2 seconds under
  normal test load, and 99.9% availability as a design objective. These are
  targets, not verified claims; report measurements and test conditions before
  asserting achievement.
- Keep changes within the rewrite scope. Do not use mock or hardcoded dashboard
  metrics in place of service data, or undertake unrelated cleanup.

## Execution Workflow and Quality Gates

1. Inspect the legacy behavior, schema, target manifests, service contracts,
   authentication, deployment configuration, and available tests before changing
   the staged target. Do not inspect or print secret values.
2. The architecture and DBA assessments MUST resolve target versions, service
   boundaries, data mappings, ID strategy, migration preconditions, and rollback
   before implementation planning commits to them.
3. Implement and validate in the sibling staging directory. Run the available
   frontend and backend builds/tests and runtime checks without weakening or
   narrowing the project's primary verification commands to force a pass.
4. Rehearse migration against isolated data. Compare entity counts, references,
   IDs or mapping records, and representative edge cases. Keep failure evidence;
   never treat a plan or generated script as proof of a completed migration.
5. Promotion is blocked until staged startup, required tests, API/service
   connectivity, data-migration validation, and rollback evidence pass. Record
   blockers and obtain explicit approval before a separately planned promotion.

## Governance

This constitution governs rewrite work and is reviewed in implementation plans,
task breakdowns, and final quality gates. A constitution violation is a critical
finding. The owner proposing an amendment MUST document its rationale, affected
principles, version impact, compatibility implications, and required approval
before downstream work relies on it. Version changes follow semantic versioning:
MAJOR for incompatible principle changes or removals, MINOR for new principles or
materially expanded constraints, and PATCH for non-semantic clarifications.
Compliance verdicts are binary PASS or FAIL; any HIGH or CRITICAL finding is FAIL.
Missing evidence is not inferred as success. Unresolved blockers or conflicting
requirements MUST be escalated to the coordinator and relevant owner before
implementation proceeds.

**Version**: 1.0.0 | **Ratified**: 2026-11-29 | **Last Amended**: 2026-11-29

## Upstream Artifacts Consumed

- `.github/modernize/rearchitecture/clarification.md` — confirmed Vite + React,
  Spring services, staged migration scope, and preservation/safety constraints.
- `.github/modernize/rearchitecture/clarification-answers.md` — supplied the
  accepted accessibility, locale, performance objectives, source-workspace
  protection, and sibling staging details.
- `.github/modernize/rearchitecture/board.md` — established task dependencies
  and that architecture, feature inventory, and DBA decisions are still pending.
- `package.json` — confirmed the current source workspace is Next.js 16, React 19,
  Drizzle, and PostgreSQL; no target versions were inferred from it.

## Evidence Mapping

- `clarification.md#Frontend` and `#Backend` → target stack and frontend constraints
  in this constitution.
- `clarification.md#Generic` and `#Downstream Usage Notes` → staging, source/data
  preservation, migration, rollback, and promotion gates.
- `clarification-answers.md#Backend` and `#General` → staged data-migration controls,
  source-workspace protection, and no-destructive-change invariants.
- `clarification-answers.md#Frontend` and `#Backend` → accessibility, localization,
  frontend approach, and explicitly unverified performance objectives.
- `board.md#Tasks` → prerequisite architecture, product, and DBA assessments
  remain owned by their assigned downstream tasks.

## Validation Notes

- Constitution template placeholders replaced; version and ISO dates checked.
- Plan and feature-spec templates reviewed; their constitution references align.
- Task template reviewed; its generic optional-test note is overridden here by
  the explicit project requirement to preserve and pass existing tests.
- No application code or database was changed in this foundation task.
