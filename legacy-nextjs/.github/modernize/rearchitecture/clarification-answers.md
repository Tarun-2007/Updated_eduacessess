---
schema: clarification-answers/v1
status: submitted
generated_at: "2026-11-28T22:53:50.085Z"
scope: [frontend, backend, generic]
questions_file: clarification-questions.json
---

# Rearchitecture Clarification Answers

## 🖥️ Frontend

- **F1** Which target frontend framework and version should the rewrite use?
  - answer: Vite + React (worker selects compatible version)
  - source: user
- **F2** What target component or UI library should the Vite React dashboard use?
  - answer: Worker assessment
  - source: user
- **F3** Provide screenshots, screen recordings, staging URLs, or paths that show the current UI to reproduce.
  - answer: The current UI is available in the existing EduAccess workspace. The application is a React/Next.js-based online examination platform with login, registration, student and admin dashboards, user management, exam management, question bank, submissions, evaluation, and results pages.

Current local development URL: http://localhost:3000

Load-balanced staging URL: http://localhost:8081

Source repository/workspace: Existing `updated eduaccess` project. Please inspect the existing frontend source, routes, components, screenshots and styles before making changes. Preserve existing functionality and improve the UI without replacing working features.
  - source: user
- **F4** Which design system, Figma file, token file, or existing CSS/theme source should the rewrite match?
  - answer: Use the existing project's CSS, Tailwind configuration, component styles, design tokens, and UI conventions as the primary design system source. Inspect the current repository to identify the existing design system and reuse it where possible. Maintain the EduAccess brand identity while improving consistency, typography, spacing, colors, cards, navigation, tables, forms, dashboards and responsive layouts. Do not introduce a completely unrelated design system.
  - source: user
- **F5** Which accessibility standard should the target dashboard meet?
  - answer: WCAG 2.2 AA
  - source: user
- **F6** Which browser and runtime compatibility targets should be supported?
  - answer: Modern evergreen
  - source: user
- **F7** What responsive or adaptive layout strategy should the dashboard use?
  - answer: Mobile-first
  - source: user
- **F8** Which locales, if any, must the dashboard support?
  - answer: English (en-IN) as the primary locale. Keep the frontend architecture extensible for future Indian language support, but full translation/localization is not required in the initial implementation.
  - source: user
- **F9** Which client-side state management approach should the Vite frontend use?
  - answer: Minimal component state + server-state library
  - source: user
- **F10** Which routing library or strategy should the Vite frontend use?
  - answer: Target repository convention
  - source: user

## ⚙️ Backend

- **B1** Which Spring framework and runtime versions should the microservices use?
  - answer: Target repository versions
  - source: user
- **B2** Which existing API contract preservation policy should apply?
  - answer: must preserve
  - source: user
- **B3** How should users, exams, attempts, and results be moved between the PostgreSQL/Drizzle source and the target Spring schema?
  - answer: TBD / assess in research phase
  - source: user
- **B4** Which authentication and authorization approach should the Spring Auth service use?
  - answer: Target repository Auth service
  - source: user
- **B5** What latency, throughput, and availability targets must the migrated services meet?
  - answer: The system should support concurrent students accessing and taking examinations, particularly during synchronized exam start and submission periods. Prioritize efficient API response times, database connection pooling, optimized queries, horizontal scalability, fault tolerance, timeout handling, idempotent submissions and reliable service communication.

Use a preliminary target of 95% of normal API requests completing within 500 ms, excluding heavy operations, and exam submission requests completing reliably within 2 seconds under normal test load. Target 99.9% service availability as a design objective. Validate all targets through load and stress testing; do not claim performance results without measured test evidence. Document achievable capacity and bottlenecks based on actual testing.
  - source: user

## 📋 General

- **G1** What specific outcome defines successful completion of this rewrite?
  - answer: feature parity with the current system; all existing user-facing behaviors preserved
  - source: user
- **G2** What components, pages, services, integrations, or behaviors must remain untouched or be excluded?
  - answer: Do not:
- Delete or replace the existing working project.
- Rebuild the application from scratch unnecessarily.
- Remove existing functionality, routes, APIs or integrations without approval.
- Destructively modify, reset or delete existing database data.
- Change existing ports, environment variables, service names or infrastructure unnecessarily.
- Introduce a duplicate Auth Service, API Gateway, database or microservice.
- Replace existing frontend architecture without a technical justification.
- Use mock or hardcoded dashboard metrics in place of real backend data.
- Expose passwords, JWT secrets, correct answers, unauthorized marks or sensitive information.
- Allow students to access admin endpoints or other students' records.
- Allow submissions after the server-authoritative deadline.
- Reopen completed exams or permit duplicate submissions improperly.
- Make unrelated changes outside the rewrite scope.
  - source: user
- **G3** How should existing tests be handled during the rewrite?
  - answer: must pass
  - source: user
- **G4** Where should the rewritten project be staged so the existing workspace and data are preserved?
  - answer: updated eduaccess-new sibling directory
  - source: user
- **G5** Are there any additional requirements, exclusions, dependencies, compliance rules, or operational constraints not covered above?
  - answer: The existing EduAccess project is partially implemented and must be treated as the source of truth. Before making any changes, thoroughly inspect the repository, frontend, backend microservices, API contracts, database schema, authentication/security configuration, Docker configuration, environment files, ports, dependencies and current functionality.

Work incrementally and provide an implementation plan before making major changes.

Preserve all existing working functionality and data. The original workspace must remain untouched. Implement the rewrite in the new sibling directory `updated eduaccess-new`.

The project should maintain its distributed microservice architecture, including Auth Service, Exam Service, Submission Service, Evaluation Service, API Gateway, Eureka Service Discovery, PostgreSQL and frontend, wherever these components already exist.

Maintain compatibility with the existing API contracts, authentication flow and frontend integrations unless changes are approved.

Use secure environment-variable-based configuration. Never hardcode secrets, passwords, JWT signing keys, database credentials or production tokens. Do not commit `.env` files or sensitive information.

Ensure proper role-based access control, secure password hashing, JWT validation, input validation, ownership checks, server-side exam timing, deadline enforcement, reliable submissions, duplicate protection and correct-answer protection.

Avoid destructive database changes. Research, document and obtain approval for the migration strategy before migrating existing data.

Reuse existing dependencies, conventions and components where appropriate. Avoid unnecessary framework upgrades, duplicate services, redundant dependencies and architectural rewrites.

The implementation must be responsive, accessible, maintainable, testable and suitable for deployment. Document setup and execution instructions, architecture, environment variables, database migrations, API contracts, testing steps, deployment requirements, known limitations and rollback procedures.

After implementation, provide a clear summary of files changed, features completed, database changes, tests executed and their results, commands to run the application, and any outstanding issues. Do not claim a feature, test, migration or performance target is complete unless it has actually been implemented and verified.
  - source: user
