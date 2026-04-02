# Career Axis

Career Axis is a full-stack career preparation platform with separate experiences for students, trainers, and admins. It combines assessments, resume building, interview scheduling, chatbot support, and dashboard analytics in one app.

## Project Structure

The workspace is organized as a monorepo:

- `Career_Axis/backend` - FastAPI backend with PostgreSQL, JWT auth, quizzes, resumes, interviews, chatbot, and admin APIs
- `Career_Axis/vite-project` - React + Vite frontend
- `backend/` - project notes and timing docs used during development

## Features

- Student portal for login, assessments, quiz attempts, quiz review, quiz results, resume building, interview tracking, chatbot, analytics, profile, and settings
- Trainer portal for dashboard access and interview management
- Admin portal for managing students, trainers, assessments, quiz creation, and system statistics
- AI-assisted quiz generation and chatbot flows
- PostgreSQL-backed persistence with JWT-based authentication

## Tech Stack

- Frontend: React, Vite, React Router, Axios
- Backend: FastAPI, SQLAlchemy, Alembic, PostgreSQL
- AI: Gemini integration for quiz and chatbot features

## Prerequisites

- Node.js 18 or newer
- Python 3.10+
- PostgreSQL
- A Gemini API key

## Backend Setup

1. Open a terminal in `Career_Axis/backend`.
2. Install the Python dependencies:

```powershell
pip install -r requirements.txt
```

3. Create or update the backend environment file with your database and Gemini settings. The repo currently keeps a local `.env` at `Career_Axis/backend/app/.env`, so make sure those values are available to the backend process when you start Uvicorn.

Example values:

```env
DATABASE_URL=postgresql://postgres:root123@localhost:5432/career_axis
SECRET_KEY=secretkey
ALGORITHM=HS256
GEMINI_API_KEY=your_gemini_api_key
```

4. Run database migrations if needed:

```powershell
python run_migrations.py
```

5. Start the backend API:

```powershell
uvicorn main:app --reload
```

The API will be available at `http://127.0.0.1:8000`.

## Frontend Setup

1. Open a terminal in `Career_Axis/vite-project`.
2. Install dependencies:

```bash
npm install
```

3. Start the development server:

```bash
npm run dev
```

The frontend will usually run at `http://localhost:5173`.

To build a production bundle:

```bash
npm run build
```

## Notes

- The frontend currently points to the local backend URL `http://127.0.0.1:8000` in its Axios configuration files.
- If you run the backend on a different host or port, update the frontend API base URLs accordingly.
- Some backend scripts create or repair schema state for older databases; use them only if you need to recover from a mismatched local setup.

## Useful Backend Scripts

- `python verify_setup.py` - checks packages, environment variables, database connectivity, Gemini configuration, and required files
- `python setup_db.py` - resets and recreates the database schema
- `python import_realistic_assessment.py` - imports realistic assessment data into the quiz tables
- `python import_aptitude_csv_multi_company.py` - imports aptitude CSV data into company quiz format
- `python dedupe_questions.py` - removes duplicate questions within the same quiz scope

## Main Areas In The App

- Auth: login and registration for student and trainer accounts
- Student: dashboard, quizzes, resume builder, interviews, chatbot, analytics
- Trainer: dashboard and interview management
- Admin: student management, trainer approvals, assessment creation, system stats

## Getting Started

1. Start PostgreSQL and create the database named in your `DATABASE_URL`.
2. Start the backend server.
3. Start the frontend dev server.
4. Open the frontend in your browser and log in with the role you want to test.

## License

No license file is included in the repository.


https://github.com/sunisha-k-s/Final_Project
