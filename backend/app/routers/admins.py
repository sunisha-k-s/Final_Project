from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from pydantic import BaseModel, Field

from app.core.dependencies import require_role, get_db
from app.models.user import User
from app.models.quiz import Quiz
from app.models.student_profile import StudentProfile
from app.models.quiz_result import QuizResult
from app.models.resume import Resume
from app.models.interview import Interview
from app.models.question import Question

router = APIRouter(
    prefix="/admin",
    tags=["Admin"]
)

ACTIVE_STUDENT_ROLE = "student"
DISABLED_STUDENT_ROLE = "student_disabled"


class GenerateQuestionsPayload(BaseModel):
    domain: Optional[str] = None
    company: Optional[str] = None
    track: Optional[str] = None
    exam_type: Optional[str] = None
    category: Optional[str] = None
    topic: Optional[str] = None
    difficulty: str
    count: int = Field(ge=1, le=100)


def _derive_exam_type(category: str) -> str:
    value = (category or "").strip().lower()
    if "verbal" in value or "english" in value:
        return "Verbal"
    if "aptitude" in value or "reason" in value or "quant" in value:
        return "Aptitude"
    return "Technical"


def _extract_cgpa(academic_details, profile: Optional[StudentProfile]):
    """Read CGPA from users.academic_details first, fallback to student_profiles."""
    if isinstance(academic_details, dict):
        cgpa = academic_details.get("cgpa")
        if cgpa is not None:
            return cgpa
    if profile and profile.cgpa is not None:
        return profile.cgpa
    return None


# ---------- Dashboard ----------

@router.get("/dashboard")
def admin_dashboard(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    total_students = db.query(func.count(User.id)).filter(User.role == "student").scalar() or 0
    total_trainers = db.query(func.count(User.id)).filter(User.role == "trainer").scalar() or 0
    return {
        "students": {
            "total": total_students,
            "active": total_students,
        },
        "trainers": {
            "total": total_trainers,
            "pending": 0,
        },
    }


# ---------- Analytics ----------

@router.get("/analytics/overview")
def analytics_overview(
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    total_students = db.query(func.count(User.id)).filter(User.role == "student").scalar() or 0
    total_interviews = db.query(func.count(Interview.id)).scalar() or 0
    return {
        "total_students": total_students,
        "interviews_this_month": total_interviews,
        "chatbot_queries": 0,
    }


@router.get("/analytics/performance")
def analytics_performance(
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    total_quiz_attempts = db.query(func.count(QuizResult.id)).scalar() or 0
    average_quiz_score = db.query(func.avg(QuizResult.percentage)).scalar() or 0

    # Lightweight model for frontend cards; values kept stable even with sparse data.
    return {
        "quiz_attempts": total_quiz_attempts,
        "avg_quiz_score": round(float(average_quiz_score), 2),
        "interview_completion_rate": 0,
        "resume_completion_rate": 0,
    }


@router.get("/analytics/activity")
def analytics_activity(
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    total_students = db.query(func.count(User.id)).filter(User.role == ACTIVE_STUDENT_ROLE).scalar() or 0
    disabled_students = db.query(func.count(User.id)).filter(User.role == DISABLED_STUDENT_ROLE).scalar() or 0
    active_trainers = db.query(func.count(User.id)).filter(User.role == "trainer").scalar() or 0

    return {
        "active_students": total_students,
        "disabled_students": disabled_students,
        "active_trainers": active_trainers,
        "recent_events": [],
    }


@router.post("/generate-questions")
def generate_questions(
    payload: GenerateQuestionsPayload,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    """Generate an assessment quiz with placeholder questions for admin UI flow."""
    difficulty = (payload.difficulty or "").strip().capitalize()
    domain = (payload.domain or "").strip()

    category = (payload.category or domain or "General").strip()
    topic = (payload.topic or category).strip()
    company = (payload.company or "CareerAxis").strip()
    track = (payload.track or "Software Engineer").strip()
    exam_type = (payload.exam_type or _derive_exam_type(category)).strip()

    if not category or not topic or not difficulty:
        raise HTTPException(status_code=400, detail="Category, topic and difficulty are required")

    quiz = Quiz(
        company=company,
        track=track,
        exam_type=exam_type,
        category=category,
        topic=topic,
        difficulty=difficulty,
        question_type="MCQ",
        question_count=payload.count,
    )
    db.add(quiz)
    db.flush()

    for index in range(1, payload.count + 1):
        question_text = f"{company} {topic} {difficulty} Question {index}"
        question = Question(
            quiz_id=quiz.id,
            company=company,
            track=track,
            exam_type=exam_type,
            category=category,
            topic=topic,
            difficulty=difficulty,
            question_type="MCQ",
            question=question_text,
            options=["Option A", "Option B", "Option C", "Option D"],
            correct_answer="Option A",
            explanation="Auto-generated question placeholder",
            source="AI",
            approved=False,
        )
        db.add(question)

    db.commit()

    return {
        "message": f"Generated quiz with {payload.count} questions successfully",
        "quiz_id": quiz.id,
        "generated_count": payload.count,
    }


# ---------- Trainer Management ----------


# ---------- Student Management ----------

@router.get("/students")
def get_students(
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    try:
        base_query = db.query(User).filter(User.role.in_([ACTIVE_STUDENT_ROLE, DISABLED_STUDENT_ROLE]))
        total = base_query.count()
        students = base_query.order_by(User.id.desc()).offset((page - 1) * limit).limit(limit).all()

        data = []
        for student in students:
            profile = db.query(StudentProfile).filter(StudentProfile.user_id == student.id).first()
            quiz_rows = db.query(QuizResult.percentage).filter(QuizResult.user_id == student.id).all()
            quiz_scores = [row[0] for row in quiz_rows if row and row[0] is not None]
            quiz_avg = round(sum(quiz_scores) / len(quiz_scores), 2) if quiz_scores else None

            interview_count = db.query(func.count(Interview.id)).filter(Interview.student_id == student.id).scalar() or 0
            has_resume = db.query(Resume.id).filter(Resume.user_id == student.id).first() is not None

            data.append(
                {
                    "id": student.id,
                    "name": student.name,
                    "email": student.email,
                    "cgpa": _extract_cgpa(student.academic_details, profile),
                    "resume_score": 100 if has_resume else None,
                    "quiz_avg": quiz_avg,
                    "interviews": interview_count,
                    "status": "Disabled" if student.role == DISABLED_STUDENT_ROLE else "Active",
                }
            )

        return {
            "data": data,
            "total": total,
            "page": page,
            "limit": limit,
        }
    except Exception as e:
        import traceback
        print(f"Error in get_students: {e}")
        traceback.print_exc()
        raise HTTPException(
            status_code=500,
            detail=f"Internal server error: {str(e)}"
        )


@router.get("/students/{student_id}")
def get_student_details(
    student_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    student = db.query(User).filter(User.id == student_id, User.role.in_([ACTIVE_STUDENT_ROLE, DISABLED_STUDENT_ROLE])).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == student.id).first()
    quiz_rows = db.query(QuizResult.percentage).filter(QuizResult.user_id == student.id).all()
    quiz_scores = [row[0] for row in quiz_rows if row and row[0] is not None]
    interview_count = db.query(func.count(Interview.id)).filter(Interview.student_id == student.id).scalar() or 0
    has_resume = db.query(Resume.id).filter(Resume.user_id == student.id).first() is not None

    return {
        "id": student.id,
        "name": student.name,
        "email": student.email,
        "phone": student.phone if hasattr(student, "phone") else None,
        "status": "Disabled" if student.role == DISABLED_STUDENT_ROLE else "Active",
        "cgpa": _extract_cgpa(student.academic_details, profile),
        "resume_score": 100 if has_resume else None,
        "quiz_scores": quiz_scores,
        "interviews": interview_count,
        # Academic details
        "university": profile.university if profile else None,
        "college": profile.college if profile else None,
        "course": profile.course if profile else None,
        "branch": profile.branch if profile else None,
        "ktu_id": profile.ktu_id if profile else None,
        "current_year": profile.current_year if profile else None,
        "graduation_year": profile.graduation_year if profile else None,
        "skills": profile.skills if profile else [],
    }


@router.put("/students/{student_id}/disable")
def disable_student(
    student_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    student = db.query(User).filter(User.id == student_id, User.role.in_([ACTIVE_STUDENT_ROLE, DISABLED_STUDENT_ROLE])).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    student.role = DISABLED_STUDENT_ROLE
    db.commit()
    return {"message": "Student disabled"}


@router.delete("/students/{student_id}")
def delete_student(
    student_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    student = db.query(User).filter(User.id == student_id, User.role.in_([ACTIVE_STUDENT_ROLE, DISABLED_STUDENT_ROLE])).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")

    db.query(StudentProfile).filter(StudentProfile.user_id == student_id).delete()
    db.query(Resume).filter(Resume.user_id == student_id).delete()
    db.query(QuizResult).filter(QuizResult.user_id == student_id).delete()
    db.query(Interview).filter(Interview.student_id == student_id).delete()
    db.delete(student)
    db.commit()

    return {"message": "Student deleted"}


# ---------- Trainer Management ----------

@router.get("/trainers/pending")
def get_pending_trainers(
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    trainers = db.query(User).filter(User.role == "trainer").all()
    return [{"id": t.id, "name": t.name, "email": t.email} for t in trainers]


@router.get("/trainers/approved")
def get_approved_trainers(
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    trainers = db.query(User).filter(User.role == "trainer").all()
    return [{"id": t.id, "name": t.name, "email": t.email} for t in trainers]


@router.put("/trainers/{trainer_id}/approve")
def approve_trainer(
    trainer_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    trainer = db.query(User).filter(User.id == trainer_id, User.role == "trainer").first()
    if not trainer:
        raise HTTPException(status_code=404, detail="Trainer not found")
    return {"message": "Trainer approved successfully"}


@router.put("/trainers/{trainer_id}/reject")
def reject_trainer(
    trainer_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    trainer = db.query(User).filter(User.id == trainer_id, User.role == "trainer").first()
    if not trainer:
        raise HTTPException(status_code=404, detail="Trainer not found")
    db.delete(trainer)
    db.commit()
    return {"message": "Trainer rejected and removed"}


@router.put("/trainers/{trainer_id}/disable")
def disable_trainer(
    trainer_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    trainer = db.query(User).filter(User.id == trainer_id, User.role == "trainer").first()
    if not trainer:
        raise HTTPException(status_code=404, detail="Trainer not found")
    return {"message": "Trainer disabled"}


# ---------- Quiz Management ----------

@router.get("/quizzes")
def list_quizzes(
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    quizzes = db.query(Quiz).all()
    return [
        {
            "id": q.id,
            "title": q.title,
            "company": q.company,
            "track": q.track,
            "exam_type": q.exam_type,
            "category": q.category,
            "topic": q.topic,
            "difficulty": q.difficulty,
            "totalQuestions": q.question_count,
            "status": "Active",
        }
        for q in quizzes
    ]


@router.delete("/quizzes/{quiz_id}")
def delete_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    db.delete(quiz)
    db.commit()
    return {"message": "Quiz deleted"}


@router.put("/quizzes/{quiz_id}/disable")
def disable_quiz(
    quiz_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")
    return {"message": "Quiz disabled"}


@router.get("/quizzes/{quiz_id}/questions")
def get_quiz_questions(
    quiz_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    questions = db.query(Question).filter(Question.quiz_id == quiz_id).all()
    return [
        {
            "id": q.id,
            "question_text": q.question,
            "source": q.source or "Unknown",
            "status": "Approved" if q.approved else "Pending",
        }
        for q in questions
    ]


class AddQuestionPayload(BaseModel):
    quiz_id: int
    question_text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_answer: str


@router.post("/questions")
def add_question(
    payload: AddQuestionPayload,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    quiz = db.query(Quiz).filter(Quiz.id == payload.quiz_id).first()
    if not quiz:
        raise HTTPException(status_code=404, detail="Quiz not found")

    option_map = {
        "A": payload.option_a,
        "B": payload.option_b,
        "C": payload.option_c,
        "D": payload.option_d,
    }
    answer_key = (payload.correct_answer or "").strip().upper()
    correct_text = option_map.get(answer_key)
    if not correct_text:
        raise HTTPException(status_code=400, detail="Correct answer must be one of A/B/C/D")

    question = Question(
        quiz_id=payload.quiz_id,
        company=quiz.company,
        track=quiz.track,
        exam_type=quiz.exam_type,
        category=quiz.category,
        topic=quiz.topic,
        difficulty=quiz.difficulty,
        question_type=quiz.question_type,
        question=payload.question_text,
        options=[payload.option_a, payload.option_b, payload.option_c, payload.option_d],
        correct_answer=correct_text,
        explanation=None,
        source="Admin",
        approved=True,
    )
    db.add(question)

    quiz.question_count = (quiz.question_count or 0) + 1
    db.commit()

    return {"message": "Question added", "question_id": question.id}


@router.put("/questions/{question_id}/approve")
def approve_question(
    question_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    question.approved = True
    db.commit()
    return {"message": "Question approved"}


@router.put("/questions/{question_id}/reject")
def reject_question(
    question_id: int,
    db: Session = Depends(get_db),
    admin=Depends(require_role("admin")),
):
    question = db.query(Question).filter(Question.id == question_id).first()
    if not question:
        raise HTTPException(status_code=404, detail="Question not found")

    quiz_id = question.quiz_id
    db.delete(question)

    if quiz_id:
        quiz = db.query(Quiz).filter(Quiz.id == quiz_id).first()
        if quiz and (quiz.question_count or 0) > 0:
            quiz.question_count -= 1

    db.commit()
    return {"message": "Question rejected and removed"}
