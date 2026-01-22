# Task Management System with Todoist Sync

A production-ready backend task management system built with Node.js, TypeScript, Express, and PostgreSQL that provides bi-directional synchronization with Todoist REST API.

## Overview

This project demonstrates a complete backend implementation with:
- Clean architecture (Controllers → Services → Repositories)
- External API integration (Todoist REST API v2)
- Bi-directional data synchronization with conflict resolution
- Automatic retry mechanism for failed syncs
- Periodic sync via cron jobs
- RESTful API design with proper error handling

## Features

- ✅ User authentication and registration
- ✅ CRUD operations for projects and tasks
- ✅ Bi-directional sync with Todoist
- ✅ Automatic retry mechanism for failed syncs
- ✅ Periodic sync via cron job
- ✅ Conflict resolution (Last Write Wins)
- ✅ RESTful API with comprehensive endpoints

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│                         API Layer                                │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐             │
│  │   User       │ │   Project    │ │    Task      │             │
│  │  Controller  │ │  Controller  │ │  Controller  │             │
│  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘             │
└─────────┼────────────────┼────────────────┼─────────────────────┘
          │                │                │
┌─────────▼────────────────▼────────────────▼─────────────────────┐
│                       Service Layer                              │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐             │
│  │   User       │ │   Project    │ │    Task      │             │
│  │   Service    │ │   Service    │ │   Service    │             │
│  └──────────────┘ └──────┬───────┘ └──────┬───────┘             │
│                          │                │                      │
│                    ┌─────▼────────────────▼─────┐               │
│                    │       SyncService          │               │
│                    │  (Bi-directional Sync)     │               │
│                    └─────────────┬──────────────┘               │
└──────────────────────────────────┼──────────────────────────────┘
                                   │
┌──────────────────────────────────┼──────────────────────────────┐
│                     Repository Layer                             │
│  ┌──────────────┐ ┌──────────────┐ ┌──────────────┐             │
│  │    User      │ │   Project    │ │    Task      │             │
│  │  Repository  │ │  Repository  │ │  Repository  │             │
│  └──────┬───────┘ └──────┬───────┘ └──────┬───────┘             │
└─────────┼────────────────┼────────────────┼─────────────────────┘
          │                │                │
┌─────────▼────────────────▼────────────────▼─────────────────────┐
│                    PostgreSQL Database                           │
│         (Users, Projects, Tasks with sync metadata)              │
└─────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    External Integration                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                   TodoistClient                           │   │
│  │         (REST API wrapper for Todoist v2 API)            │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Layer Responsibilities

| Layer | Responsibility |
|-------|----------------|
| **Controllers** | HTTP request/response handling, input validation, response formatting |
| **Services** | Business logic, orchestration, sync coordination |
| **Repositories** | Data access via TypeORM, query building |
| **External Client** | Todoist API communication, request/response mapping |

## Tech Stack

- **Runtime**: Node.js 18+
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL 14+
- **ORM**: TypeORM
- **External API**: Todoist REST API v2
- **Job Scheduler**: node-cron

## API Endpoints

### Authentication
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| POST | `/api/users/register` | Register new user | `{ "email": "string", "password": "string" }` |
| POST | `/api/users/login` | Login and get token | `{ "email": "string", "password": "string" }` |

### Todoist Integration
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| POST | `/api/users/todoist/connect` | Connect Todoist account | `{ "todoistToken": "string" }` |
| POST | `/api/users/todoist/disconnect` | Disconnect Todoist | - |

### Projects
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| GET | `/api/projects` | List all user projects | - |
| GET | `/api/projects/:id` | Get project by ID | - |
| POST | `/api/projects` | Create new project | `{ "name": "string" }` |
| PUT | `/api/projects/:id` | Update project | `{ "name": "string" }` |
| DELETE | `/api/projects/:id` | Delete project | - |

### Tasks
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| GET | `/api/tasks` | List all user tasks | - |
| GET | `/api/tasks/:id` | Get task by ID | - |
| POST | `/api/tasks` | Create new task | `{ "title": "string", "description": "string?", "projectId": "uuid?" }` |
| PUT | `/api/tasks/:id` | Update task | `{ "title": "string?", "description": "string?", "isCompleted": "boolean?", "projectId": "uuid?" }` |
| DELETE | `/api/tasks/:id` | Delete task | - |

### Sync
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| POST | `/api/sync/trigger` | Manually trigger sync | - |
| POST | `/api/sync/initial` | Perform initial bulk sync | - |
| GET | `/api/health` | Health check | - |

### Response Format
All endpoints return responses in this format:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully"
}
```

### Authentication
All endpoints except `/api/users/register`, `/api/users/login`, and `/api/health` require authentication:
```
Authorization: Bearer YOUR_USER_TOKEN
```

## Installation & Setup

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Todoist account with API token

### Quick Start

1. **Clone the repository:**
```bash
git clone <repository-url>
cd task-management
```

2. **Install dependencies:**
```bash
npm install
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your PostgreSQL credentials
```

**Required environment variables:**
- `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`, `DB_DATABASE`
- Other variables have sensible defaults

4. **Start the application:**
```bash
# Development (with hot reload)
npm run dev

# Production
npm run build
npm start
```

The application will be available at `http://localhost:3000`. 

**Database tables will be created automatically** using TypeORM's `synchronize: true` - no manual SQL scripts needed.

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `DB_HOST` | PostgreSQL host | localhost | Yes |
| `DB_PORT` | PostgreSQL port | 5432 | Yes |
| `DB_USERNAME` | Database username | postgres | Yes |
| `DB_PASSWORD` | Database password | - | Yes |
| `DB_DATABASE` | Database name | task_management | Yes |
| `PORT` | Server port | 3000 | No |
| `NODE_ENV` | Environment | development | No |
| `TODOIST_API_URL` | Todoist API base URL | https://api.todoist.com/rest/v2 | No |
| `SYNC_RETRY_LIMIT` | Max sync retries | 3 | No |
| `SYNC_CRON_SCHEDULE` | Sync cron schedule | */5 * * * * | No |

## Getting a Todoist API Token

1. Go to [Todoist Integrations](https://todoist.com/app/settings/integrations)
2. Scroll to "API token" section
3. Generate/copy your API token
4. Use it with the `/api/users/todoist/connect` endpoint

## Testing the Application

### Option 1: Use Provided Test Account

For quick testing, I have used the following Todoist credentials:

- **Todoist Account Email**: `shelarjd007@gmail.com`
- **Password**: `Abc@123456789`
- **API Token**: `81dabe6bec2ce90785a9341497d88286ff1e312f`

**Note**: A database dump file (`task_management.tar`) is included with a pre-configured test user.

### Option 2: Use Your Own Todoist Account

1. Create an account at [Todoist](https://todoist.com)
2. Get your API token from [Todoist Integrations](https://todoist.com/app/settings/integrations)
3. Register via `/api/users/register` endpoint
4. Connect Todoist via `/api/users/todoist/connect` endpoint

### Testing with Postman

A complete Postman collection is included (`Task-Management.postman_collection.json`) with all 17 endpoints pre-configured.

## Project Structure

```
src/
├── config/
│   ├── data-source.ts      # TypeORM configuration
│   └── index.ts            # App configuration
├── controllers/            # HTTP request handlers
│   ├── ProjectController.ts
│   ├── TaskController.ts
│   ├── UserController.ts
│   └── SyncController.ts
├── entities/               # Database entities
│   ├── User.ts
│   ├── Project.ts
│   └── Task.ts
├── external/
│   └── TodoistClient.ts    # Todoist API wrapper
├── jobs/
│   ├── sync-cron.ts        # Periodic sync job
│   └── retry-failed-syncs.ts
├── middleware/
│   ├── auth.ts
│   └── errorHandler.ts
├── repositories/           # Data access layer
│   ├── UserRepository.ts
│   ├── ProjectRepository.ts
│   └── TaskRepository.ts
├── routes/                 # API routes
│   ├── userRoutes.ts
│   ├── projectRoutes.ts
│   ├── taskRoutes.ts
│   └── syncRoutes.ts
├── services/               # Business logic
│   ├── UserService.ts
│   ├── ProjectService.ts
│   ├── TaskService.ts
│   └── SyncService.ts      # Core sync logic
├── types/                  # TypeScript definitions
│   ├── dto.ts
│   ├── enums.ts
│   └── todoist.ts
└── index.ts                # Application entry point
```

## Database Schema

Database tables are created automatically via TypeORM's `synchronize: true`. The schema includes:

- **Users**: Authentication and Todoist integration
- **Projects**: Task containers with sync metadata
- **Tasks**: Individual tasks with completion status


## Future Improvements

This project demonstrates core backend development skills with a focus on the main requirements: bi-directional sync, clean architecture, and reliable data synchronization.

The following enhancements are known improvements that could be added

### Security & Performance
- **Rate Limiting**: Implement request throttling (e.g., `express-rate-limit`)
- **JWT Authentication**: Replace simple token auth with JWT with refresh tokens
- **Input Validation**: Add comprehensive validation middleware (e.g., `joi`, `class-validator`)
- **CORS Configuration**: Implement proper CORS policies for production
- **Helmet.js**: Add security headers
- **Database Connection Pooling**: Optimize PostgreSQL connections

### API Documentation
- **Swagger/OpenAPI**: Auto-generated API documentation
- **API Versioning**: Implement `/api/v1/` versioning strategy

### Code Quality
- **ESLint**: Enforce coding standards
- **Prettier**: Code formatting
- **Husky**: Pre-commit hooks for linting and testing

## License

MIT
