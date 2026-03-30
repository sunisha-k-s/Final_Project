from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.database.database import engine
from app.database.base import Base
from app.routers import auth, resumes, admins, quizzes, interviews, user

Base.metadata.create_all(bind=engine)


def _ensure_student_profile_columns() -> None:
    """Patch schema drift in dev DBs where alembic revision and table columns diverged."""
    with engine.begin() as connection:
        connection.execute(
            text("ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS ktu_id VARCHAR")
        )
        connection.execute(
            text("ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS phone VARCHAR")
        )
        connection.execute(
            text("ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS github_url VARCHAR")
        )
        connection.execute(
            text("ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS linkedin_url VARCHAR")
        )

app = FastAPI(title="Career Axis API")


@app.on_event("startup")
def startup_schema_guard() -> None:
    _ensure_student_profile_columns()

# CORS middleware - must be added first
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global exception handler for better error responses with CORS
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    import traceback
    print(f"Global exception handler: {exc}")
    traceback.print_exc()
    return JSONResponse(
        status_code=500,
        content={"detail": str(exc)},
    )

app.include_router(auth.router)
app.include_router(user.router, prefix="/users")
app.include_router(resumes.router)
app.include_router(admins.router)
app.include_router(quizzes.router)
app.include_router(interviews.router)

@app.get("/")
def root():
    return {"message": "FastAPI + PostgreSQL connected successfully!"}
