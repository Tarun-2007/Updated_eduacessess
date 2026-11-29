# Reviewer demo backend (Render Free)

This is a lightweight reviewer deployment for the current frontend. It deploys the existing Auth Service with a Render Postgres database. Reviewers can check the live health endpoint, register a student, log in, receive a signed JWT, and fetch the protected profile endpoint. User passwords are BCrypt-hashed and public registration cannot assign the ADMIN role.

## Deploy

Create a Render Blueprint from `Tarun-2007/Updated_eduacessess`, choose the `backend` branch, and apply the `render.yaml` Blueprint. It creates one free web service and one free Postgres database in Singapore. Render generates `JWT_SECRET` automatically. The remaining Spring services are not included in this basic demo because Render's free web services cannot receive private-network traffic.

Free web services sleep after 15 minutes without requests and can take about a minute to wake. The free database has a 30-day lifetime and 1 GB storage. Treat this as temporary review data, not production storage.

## Connect the frontend

After the Auth Service deploys, copy its public Render URL and set the Vercel production variable `VITE_API_BASE_URL` to that URL (no trailing slash). The service runs under the `/auth-service` context path to match the existing frontend API calls. Then redeploy the Vercel frontend.

The current frontend's login and registration flows are backed by this demo service. Exam, submission, and evaluation screens require the remaining microservices and are outside this basic deployment.
