# EduAssess Global Dashboard

Professional control dashboard for **PS012 – Distributed Online Examination & Automated Evaluation Engine**.

## Run for the review

1. Start Eureka Server (`8761`), then Auth (`8091`), Exam (`8092`), Submission (`8093`), Evaluation (`8084`), and API Gateway (`8080`) from STS.
2. In this folder, run `npm.cmd run dev`.
3. Open the local URL printed by Vite (normally `http://localhost:5173`).
4. Use **Service Health** to verify each process, then use **Refresh live data**. The dashboard requests data through `http://localhost:8080` by default.

## Gateway routes expected

The live dashboard expects the discovery routes currently described for the project:

- `/exam-service/exams`
- `/submission-service/submissions`
- `/evaluation-service/evaluations`

## CORS needed for browser data requests

Allow the frontend origin at the API Gateway. For a development review, configure Gateway CORS to permit `http://localhost:5173`, methods `GET, POST, PUT, DELETE, OPTIONS`, and the `Authorization` and `Content-Type` headers. Keep JWT enforcement at the gateway / services as appropriate.

The interface has intentionally useful empty/demo states until the Gateway hostname-routing issue is resolved, so it remains presentable while accurately showing when live records cannot be reached.
