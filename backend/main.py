from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

import app.models  # Ensure all SQLAlchemy models are registered
from app.database.database import engine
from app.database.base import Base
from app.routers import auth, user, trainers, admins, quizzes, company_quiz, quiz_generator, chatbot, resumes, interviews

# -------------------------
# Create FastAPI app
# -------------------------
app = FastAPI(title="Career Axis API")

# -------------------------
# CORS Middleware (FIXED)
# -------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
        "http://localhost:5175",
        "http://127.0.0.1:5175",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------
# Create DB Tables
# -------------------------
Base.metadata.create_all(bind=engine)


def _ensure_resume_columns() -> None:
    """Add missing resume columns for older PostgreSQL databases."""
    if engine.url.get_backend_name() != "postgresql":
        return

    ddl_statements = [
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS job_role VARCHAR",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS key_strength VARCHAR",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS domain VARCHAR",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS technical_skills JSONB",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS tools JSONB",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS internships JSONB",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS certifications JSONB",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS achievements JSONB",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS languages JSONB",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS phone VARCHAR",
        "ALTER TABLE resumes ADD COLUMN IF NOT EXISTS address VARCHAR",
    ]

    with engine.begin() as conn:
        for ddl in ddl_statements:
            conn.execute(text(ddl))


_ensure_resume_columns()


def _ensure_interview_columns() -> None:
    """Add missing interview/notification columns for older PostgreSQL databases."""
    if engine.url.get_backend_name() != "postgresql":
        return

    ddl_statements = [
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS trainer_id INTEGER",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS date DATE",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS time TIME",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS position VARCHAR(100)",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS notes TEXT",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS status VARCHAR(20)",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS join_link VARCHAR",
        "ALTER TABLE interviews ADD COLUMN IF NOT EXISTS feedback_score INTEGER",
        "ALTER TABLE interviews ALTER COLUMN status SET DEFAULT 'available'",
        "CREATE TABLE IF NOT EXISTS notifications ("
        "id SERIAL PRIMARY KEY, "
        "user_id INTEGER NOT NULL REFERENCES users(id), "
        "interview_id INTEGER NOT NULL REFERENCES interviews(id), "
        "message VARCHAR NOT NULL, "
        "created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT now()"
        ")",
        "CREATE INDEX IF NOT EXISTS ix_notifications_user_id ON notifications(user_id)",
        "CREATE INDEX IF NOT EXISTS ix_notifications_interview_id ON notifications(interview_id)",
    ]

    with engine.begin() as conn:
        for ddl in ddl_statements:
            conn.execute(text(ddl))


_ensure_interview_columns()

# -------------------------
# Include Routers
# -------------------------
app.include_router(auth.router, prefix="/auth")
app.include_router(user.router)
app.include_router(trainers.router)
app.include_router(admins.router)
app.include_router(quizzes.router)
app.include_router(company_quiz.router)
app.include_router(quiz_generator.router)  # ✅ NEW: Gemini → DB Quiz Generator
app.include_router(chatbot.router)  # ✅ NEW: Chatbot with Gemini AI
app.include_router(resumes.router)
app.include_router(interviews.router)

# -------------------------
# Root Endpoint
# -------------------------
@app.get("/")
def root():
    return {"message": "FastAPI + PostgreSQL connected successfully!"}
