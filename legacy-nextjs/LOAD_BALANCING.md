# Running EduAssess with load balancing

The Compose setup runs two identical Next.js containers behind Nginx. Nginx uses
the least-connections policy and retries eligible requests on the other instance
if an upstream is unavailable. Both app instances share PostgreSQL and the same
JWT secret; no sticky sessions are required.

## Start locally

1. Start Docker Desktop.
2. Copy `.env.example` to `.env`. Set `DATABASE_URL` to the PostgreSQL database
   used by EduAssess. For a database running on this Windows host, use
   `host.docker.internal` instead of `localhost`.
3. Replace `JWT_SECRET` with a random value of at least 32 bytes. For example:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`
   Use the same secret for every instance and keep `.env` private.
4. From the project directory, run:

   ```powershell
   docker compose up --build -d
   ```

5. Open [http://localhost:8080](http://localhost:8080). Check
   [http://localhost:8080/api/health](http://localhost:8080/api/health) for
   database connectivity.

The containers share one built image, so they use the same Next.js build and
static assets. The load balancer is published on port `8080` to avoid conflicting
with the existing local development server on port `3000`.

To stop the stack, run `docker compose down`. If Docker Desktop is unavailable,
the existing `npm run dev` workflow remains unchanged and is not load-balanced.
