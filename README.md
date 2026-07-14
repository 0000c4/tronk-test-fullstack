# Todo App — Laravel + Nuxt 3

Full-stack task management application with authentication, CRUD operations, role-based access, and a modern SPA interface.

## Tech Stack

- **Backend:** Laravel 12, PHP 8.2+, SQLite, Sanctum (Bearer Token Auth)
- **Frontend:** Nuxt 3, Vue 3 Composition API, TypeScript

## Auth Approach

**Laravel Sanctum with Bearer Token** — chosen for simplicity and stateless API access. On login, the server returns a plain-text token that the frontend stores in a cookie (`auth-token`). All subsequent API requests include this token in the `Authorization: Bearer <token>` header. This approach works well for SPA + API setups without needing cookie-based session handling.

## Quick Start

### Prerequisites

- PHP 8.2+
- Composer
- Node.js 18+
- npm

### Backend Setup

```bash
cd backend

# Install dependencies
composer install

# Copy environment file
cp .env.example .env

# Generate app key
php artisan key:generate

# Run migrations and seeders
php artisan migrate:fresh --seed

# Start the API server
php artisan serve --host=0.0.0.0 --port=8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

The frontend will be available at `http://localhost:3000`.

## Test Users

| Role  | Email               | Password |
|-------|---------------------|----------|
| Admin | admin@example.com   | password |
| User  | user@example.com    | password |

## API Endpoints

### Authentication

| Method | Endpoint            | Description          | Access |
|--------|---------------------|----------------------|--------|
| POST   | /api/auth/login     | Login, returns token | Public |
| POST   | /api/auth/logout    | Logout, revoke token | Auth   |
| GET    | /api/user           | Get current user     | Auth   |

### Tasks

| Method | Endpoint          | Description              | Access      |
|--------|-------------------|--------------------------|-------------|
| GET    | /api/tasks        | List tasks (paginated)   | Auth        |
| POST   | /api/tasks        | Create a task            | Auth        |
| GET    | /api/tasks/{id}   | Get a single task        | Auth        |
| PUT    | /api/tasks/{id}   | Update a task            | Owner/Admin |
| DELETE | /api/tasks/{id}   | Delete a task            | Owner/Admin |

### Query Parameters for GET /api/tasks

- `page` — Page number (default: 1)
- `per_page` — Items per page (default: 15, max: 50)
- `status` — Filter by status: `pending`, `in_progress`, `completed`
- `search` — Search in title and description
- `sort_by` — Sort field: `title`, `status`, `due_date`, `created_at` (default)
- `sort_order` — `asc` or `desc` (default: `desc` for created_at)

## Features

- ✅ User authentication (login/logout)
- ✅ CRUD operations for tasks
- ✅ Role-based access (admin sees all tasks, user sees own)
- ✅ Search with debounce
- ✅ Filter by status
- ✅ Sort by deadline, status, title, date
- ✅ Pagination
- ✅ Form validation (client + server)
- ✅ Loading, error, and empty states
- ✅ Responsive design
- ✅ JSON error responses (401, 403, 404, 422, 500)