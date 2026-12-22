# Task Manager API

The backend for a team task board. Projects hold tasks, tasks move through a workflow, and clients can search, filter, sort and page through them. Data is saved to disk, so it survives a restart.

Built with Express 5 and Node.js 20.6+. Express is the only dependency.

## Setup

1. Run: npm install
2. Create a .env file:

PORT=3000
API_KEY=s3cret
DATA_FILE=data/db.json

3. Run: npm run dev

The API runs at http://localhost:3000

## Endpoints

GET /health
GET /projects
POST /projects
GET /projects/:projectId
PATCH /projects/:projectId
DELETE /projects/:projectId (needs x-api-key, ?force=true deletes its tasks)
GET /projects/:projectId/tasks
POST /projects/:projectId/tasks
GET /tasks
GET /tasks/:taskId
PATCH /tasks/:taskId
DELETE /tasks/:taskId (needs x-api-key)
GET /stats

## Task list queries

status, priority, tag, overdue, q (search), sort (createdAt, dueDate, priority; "-" reverses), page, limit

Example: /tasks?status=open&sort=-priority&limit=5

## Rules

- The server sets id, dates and the starting status. The client never does.
- Status moves: open <-> in_progress <-> done. Any other move returns 409.
- Project names are unique, ignoring case.
- Every error is JSON with an "error" field. Validation errors add "details".