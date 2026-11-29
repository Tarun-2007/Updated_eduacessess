# Backend deployment (Railway)

The Spring backend contains six independent services. Deploy each as its own Railway service from this repository's `backend` branch, with the service root directory set to one of:

- `api-gateway`
- `auth-service`
- `eureka-server`
- `exam-service`
- `submission-service`
- `evaluation-service`

Each directory contains a Dockerfile. Deploy one Railway PostgreSQL database in the same Railway project and environment. Keep Eureka, the database, and the four domain services private. Generate a public domain only for `api-gateway`.

## Variables

Set `SERVER_PORT=8761` on `eureka-server`. The other services use their injected `PORT` when available; the gateway must listen on the injected `PORT` for its public domain.

Set `EUREKA_URL` on every service except Eureka to `http://eureka-server.railway.internal:8761/eureka/` (use your Eureka service's private DNS name if it differs).

Set these variables on `auth-service` and `api-gateway` to the same newly generated random secret of at least 32 bytes:

- `JWT_SECRET`

For each of `auth-service`, `exam-service`, `submission-service`, and `evaluation-service`, set:

- `SPRING_DATASOURCE_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}`
- `SPRING_DATASOURCE_USERNAME=${{Postgres.PGUSER}}`
- `SPRING_DATASOURCE_PASSWORD=${{Postgres.PGPASSWORD}}`
- `DB_SCHEMA` to `auth`, `exam`, `submission`, or `evaluation` for the corresponding service
- `EUREKA_URL` to the private Eureka URL above

On `api-gateway`, set `FRONTEND_ORIGIN` to `https://frontend-mu-rouge-74.vercel.app`. Configure the generated public domain to forward to the gateway's injected port.

After the gateway is online, add `VITE_API_BASE_URL` to the Vercel production environment with the gateway's public base URL (no trailing `/gateway` path), then redeploy the frontend. Vite reads this variable at build time.

## First administrator

Public registration creates student accounts only. Create the first administrator directly in the auth schema after deployment, using a BCrypt password hash, or use a controlled bootstrap process before exposing admin operations. Never allow public clients to set `role=ADMIN`.
