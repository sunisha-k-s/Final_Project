from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.database.session import SessionLocal
from app.models.user import User
from app.schemas.user import UserCreate
from app.dependencies.auth import get_current_user
from app.models.student_profile import StudentProfile
from app.models.quiz_result import QuizResult
from app.models.quiz import Quiz
from app.models.interview import Interview
from pydantic import BaseModel
from app.core.security import hash_password, verify_password

router = APIRouter(tags=["Users"])

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/")
def create_user(user: UserCreate, db: Session = Depends(get_db)):
    new_user = User(**user.dict())
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user


@router.get("/me")
def read_current_user(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return the authenticated user's core registration + profile data."""
    profile = (
        db.query(StudentProfile)
        .filter(StudentProfile.user_id == current_user.id)
        .first()
    )

    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role,
        "university": profile.university if profile else None,
        "college": profile.college if profile else None,
        "course": profile.course if profile else None,
        "branch": profile.branch if profile else None,
        "ktu_id": profile.ktu_id if profile else None,
        "current_year": profile.current_year if profile else None,
        "graduation_year": profile.graduation_year if profile else None,
        "cgpa": profile.cgpa if profile else None,
        "skills": profile.skills if profile else [],
        "phone": profile.phone if profile else None,
        "github_url": profile.github_url if profile else None,
        "linkedin_url": profile.linkedin_url if profile else None,
    }


@router.get("/me/analytics")
def read_student_analytics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return student analytics from quiz results and interview history."""
    quiz_rows = (
        db.query(QuizResult)
        .filter(QuizResult.user_id == current_user.id)
        .order_by(QuizResult.submitted_at.desc())
        .all()
    )

    quiz_attempts = len(quiz_rows)
    avg_quiz_score = round(sum(r.percentage for r in quiz_rows) / quiz_attempts, 2) if quiz_attempts else 0

    module_base = ["Aptitude", "Logical Reasoning", "Verbal", "Technical"]
    module_progress_map = {name: 0 for name in module_base}

    exam_rows = (
        db.query(Quiz.exam_type, func.avg(QuizResult.percentage))
        .join(Quiz, Quiz.id == QuizResult.quiz_id)
        .filter(QuizResult.user_id == current_user.id)
        .group_by(Quiz.exam_type)
        .all()
    )

    for exam_type, avg_pct in exam_rows:
        key = exam_type or "Technical"
        pct = round(float(avg_pct or 0), 2)
        module_progress_map[key] = pct

    modules = [
        {"name": name, "progress": module_progress_map.get(name, 0)}
        for name in module_base
    ]

    dynamic_modules = [
        {"name": name, "progress": value}
        for name, value in module_progress_map.items()
        if name not in module_base
    ]
    modules.extend(dynamic_modules)

    total_modules = len(modules)
    completed_modules = len([m for m in modules if m["progress"] >= 70])
    overall_progress = round(sum(m["progress"] for m in modules) / total_modules, 2) if total_modules else 0

    interview_rows = (
        db.query(Interview)
        .filter(Interview.student_id == current_user.id)
        .order_by(Interview.date.desc(), Interview.time.desc())
        .all()
    )

    interview_history = []
    scored_interviews = []
    for row in interview_rows:
        score = row.feedback_score if row.feedback_score is not None else None
        if score is not None:
            scored_interviews.append(score)

        interview_history.append(
            {
                "date": row.date.isoformat() if row.date else None,
                "type": row.position,
                "status": row.status,
                "score": score,
            }
        )

    avg_interview_score = round(sum(scored_interviews) / len(scored_interviews), 2) if scored_interviews else 0

    return {
        "summary": {
            "total_modules": total_modules,
            "completed_modules": completed_modules,
            "avg_interview_score": avg_interview_score,
            "mock_interviews": len(interview_rows),
            "overall_progress": overall_progress,
            "quiz_attempts": quiz_attempts,
            "avg_quiz_score": avg_quiz_score,
        },
        "modules": modules,
        "interviews": interview_history,
    }


# Schema for updating user profile
class UpdateProfileSchema(BaseModel):
    email: str = None
    phone: str = None
    skills: list = None


# Schema for changing password
class ChangePasswordSchema(BaseModel):
    old_password: str
    new_password: str


@router.put("/me/profile")
def update_user_profile(
    update_data: UpdateProfileSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update user email, phone, and skills (Student profile only)."""
    try:
        # Update email if provided
        if update_data.email:
            update_data.email = update_data.email.strip().lower()
            # Check if email already exists for another user
            existing = db.query(User).filter(
                User.email == update_data.email,
                User.id != current_user.id
            ).first()
            if existing:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Email already in use"
                )
            current_user.email = update_data.email

        # Update student profile if it exists
        profile = db.query(StudentProfile).filter(
            StudentProfile.user_id == current_user.id
        ).first()

        if profile:
            if update_data.phone:
                if not hasattr(profile, 'phone'):
                    # Phone column might not exist yet, skip
                    pass
                else:
                    profile.phone = update_data.phone.strip()

            if update_data.skills:
                profile.skills = update_data.skills

        db.commit()
        db.refresh(current_user)
        
        return {
            "message": "Profile updated successfully",
            "email": current_user.email,
            "skills": profile.skills if profile else []
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )


@router.post("/me/change-password")
def change_password(
    password_data: ChangePasswordSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Change user password."""
    try:
        # Verify old password
        if not verify_password(password_data.old_password, current_user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid current password"
            )

        # Update password
        current_user.password_hash = hash_password(password_data.new_password)
        db.commit()

        return {"message": "Password changed successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )
