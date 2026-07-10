# ProjectFlow — Project Management Tool

A full-stack project management application built with React, Node.js, Express, MongoDB, and Socket.io. Supports real-time collaboration, task boards, team member management, and task comments.

---

## Tech Stack

| Layer     | Technology                              |
|-----------|-----------------------------------------|
| Frontend  | React 19, React Router v7, Axios, Vite  |
| Backend   | Node.js, Express 5, Socket.io           |
| Database  | MongoDB (Mongoose)                      |
| Auth      | JWT + bcryptjs                          |
| Real-time | Socket.io (WebSockets)                  |

---

## Features

- User registration and login with JWT authentication
- Create, update, and delete projects with custom colors
- Kanban-style task board (To Do / In Progress / Done)
- Task priority levels (Low / Medium / High)
- Assign tasks to team members with due dates
- Add and remove project members by email
- Task comments with real-time updates via Socket.io
- Protected routes — only project members can access project data

---

## Project Structure

```
Task 03 Project Management Tool/
├── backend/
│   ├── middleware/       # JWT auth middleware
│   ├── models/           # Mongoose models (User, Project, Task, Comment)
│   ├── routes/           # Express routes (auth, projects, tasks)
│   ├── database.js       # MongoDB connection
│   ├── server.js         # Express + Socket.io server entry point
│   └── .env              # Environment variables
└── frontend/
    ├── src/
    │   ├── components/   # Reusable UI components
    │   ├── context/      # React context (auth, etc.)
    │   ├── pages/        # Dashboard, Login, Register, ProjectBoard
    │   └── api.js        # Axios API client
    └── index.html
```

---

## Getting Started

### Prerequisites

- Node.js >= 18
- MongoDB (local or Atlas)

### Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend/` directory:

```env
PORT=5003
MONGO_URI=<your_mongodb_connection_string>
JWT_SECRET=<your_jwt_secret>
CLIENT_URL=http://localhost:5173
```

Start the server:

```bash
npm run dev
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The app will be available at `http://localhost:5173`.

---

## API Endpoints

### Auth — `/api/auth`
| Method | Endpoint    | Description         |
|--------|-------------|---------------------|
| POST   | `/register` | Register a new user |
| POST   | `/login`    | Login and get JWT   |

### Projects — `/api/projects`
| Method | Endpoint                        | Description                  |
|--------|---------------------------------|------------------------------|
| GET    | `/`                             | Get all user projects        |
| POST   | `/`                             | Create a new project         |
| GET    | `/:id`                          | Get a single project         |
| PUT    | `/:id`                          | Update a project (owner)     |
| DELETE | `/:id`                          | Delete a project (owner)     |
| POST   | `/:id/members`                  | Add a member by email        |
| DELETE | `/:id/members/:userId`          | Remove a member              |

### Tasks — `/api/tasks`
| Method | Endpoint                          | Description                  |
|--------|-----------------------------------|------------------------------|
| GET    | `/project/:projectId`             | Get all tasks for a project  |
| POST   | `/`                               | Create a task                |
| GET    | `/:id`                            | Get a single task            |
| PUT    | `/:id`                            | Update a task                |
| DELETE | `/:id`                            | Delete a task                |
| GET    | `/:id/comments`                   | Get task comments            |
| POST   | `/:id/comments`                   | Add a comment                |
| DELETE | `/:taskId/comments/:commentId`    | Delete a comment (author)    |

---

## Real-Time Events (Socket.io)

| Event           | Direction        | Description                          |
|-----------------|------------------|--------------------------------------|
| `join_project`  | Client → Server  | Join a project room                  |
| `leave_project` | Client → Server  | Leave a project room                 |
| `task_created`  | Broadcast        | Notify room of new task              |
| `task_updated`  | Broadcast        | Notify room of task update           |
| `task_deleted`  | Broadcast        | Notify room of task deletion         |
| `comment_added` | Broadcast        | Notify room of new comment           |

---

## License

ISC
