from datetime import datetime
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import require_role, get_current_user
from app.models.interview import Interview
from app.models.notification import Notification
from app.models.user import User
from app.models.student_profile import StudentProfile
from app.models.resume import Resume
from app.models.quiz_result import QuizResult
from app.schemas.interview import (
	InterviewCreate,
	InterviewResponse,
	AssignedStudentOut,
	PastInterviewOut,
	FeedbackCreate,
	StudentAvailableSlotOut,
	StudentBookSlotOut,
	StudentMyInterviewOut,
)

router = APIRouter(prefix="/interviews", tags=["Interviews"])


def _build_deterministic_join_link(interview_id: int) -> str:
	# Stable room id per interview to ensure trainer/student always get the same room.
	return f"https://meet.jit.si/career-axis-interview-{interview_id}"


def _shared_join_link(interview: Interview) -> str | None:
	if not interview or interview.student_id is None:
		return None
	return _build_deterministic_join_link(interview.id)


def _normalized_role(user: User) -> str:
	return (getattr(user, "role", "") or "").strip().lower()


def _is_student(user: User) -> bool:
	return _normalized_role(user) in {"student", "students"}


def _is_trainer(user: User) -> bool:
	return _normalized_role(user) in {"trainer", "trainers"}


@router.post("/trainer/create", response_model=InterviewResponse)
def create_interview_slot(
	data: InterviewCreate,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_trainer(current_user):
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	interview = Interview(
		trainer_id=current_user.id,
		student_id=None,
		date=data.date,
		time=data.time,
		time_from=data.time_from,
		time_to=data.time_to,
		position=data.position,
		notes=data.notes,
		status="available",
		join_link=None,
		feedback=None,
	)

	db.add(interview)
	db.commit()
	db.refresh(interview)
	return interview


@router.get("/student/available", response_model=List[StudentAvailableSlotOut])
def get_available_interviews(
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_student(current_user):
		raise HTTPException(status_code=403, detail="Only students allowed")

	interviews = (
		db.query(Interview)
		.filter(Interview.status == "available", Interview.student_id.is_(None))
		.order_by(Interview.date, Interview.time)
		.all()
	)

	return [
		{
			"id": i.id,
			"date": i.date,
			"time": i.time,
			"time_from": i.time_from,
			"time_to": i.time_to,
			"position": i.position,
			"trainer_name": i.trainer.name if i.trainer else "Trainer",
		}
		for i in interviews
	]


@router.post("/student/book/{interview_id}", response_model=StudentBookSlotOut)
def book_interview(
	interview_id: int,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_student(current_user):
		raise HTTPException(status_code=403, detail="Only students allowed")

	interview = (
		db.query(Interview)
		.filter(
			Interview.id == interview_id,
			Interview.status == "available",
			Interview.student_id.is_(None),
		)
		.with_for_update()
		.first()
	)

	if not interview:
		raise HTTPException(status_code=400, detail="Slot already booked")

	interview.student_id = current_user.id
	interview.status = "scheduled"
	# Assign deterministic room as soon as slot is booked so both sides resolve to same room id.
	interview.join_link = _shared_join_link(interview)

	# Build time display string
	time_display = ""
	if interview.time_from and interview.time_to:
		time_display = f"from {interview.time_from} to {interview.time_to}"
	elif interview.time:
		time_display = f"at {interview.time}"

	notification = Notification(
		user_id=interview.trainer_id,
		interview_id=interview.id,
		message=(
			f"Slot on {interview.date} {time_display} "
			f"was booked by {current_user.name or current_user.email}"
		),
	)

	db.add(notification)
	db.commit()
	db.refresh(interview)

	return interview


@router.post("/trainer/start/{interview_id}")
def start_interview_session(
	interview_id: int,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_trainer(current_user):
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	interview = (
		db.query(Interview)
		.filter(Interview.id == interview_id, Interview.trainer_id == current_user.id)
		.first()
	)
	if not interview:
		raise HTTPException(status_code=404, detail="Interview not found")

	if interview.student_id is None:
		raise HTTPException(status_code=400, detail="No student booked for this slot")

	if interview.status == "completed":
		raise HTTPException(status_code=400, detail="Interview already completed")

	interview.status = "live"
	interview.join_link = _build_deterministic_join_link(interview.id)

	db.commit()
	db.refresh(interview)

	return {
		"message": "Interview session started",
		"id": interview.id,
		"status": interview.status,
		"join_link": interview.join_link,
	}


@router.get("/trainer/my-interviews", response_model=List[InterviewResponse])
def get_trainer_interviews(
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_trainer(current_user):
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	interviews = (
		db.query(Interview)
		.filter(Interview.trainer_id == current_user.id)
		.order_by(Interview.date, Interview.time)
		.all()
	)

	return [
		{
			"id": i.id,
			"trainer_id": i.trainer_id,
			"student_id": i.student_id,
			"date": i.date,
			"time": i.time,
			"time_from": i.time_from,
			"time_to": i.time_to,
			"position": i.position,
			"notes": i.notes,
			"status": i.status,
			"trainer": i.trainer,
			"student": i.student,
			"join_link": _shared_join_link(i),
		}
		for i in interviews
	]


@router.post("/trainer/complete/{interview_id}")
def complete_interview(
	interview_id: int,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if current_user.role != "trainer":
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	interview = (
		db.query(Interview)
		.filter(Interview.id == interview_id, Interview.trainer_id == current_user.id)
		.first()
	)
	if not interview:
		raise HTTPException(status_code=404, detail="Interview not found")

	interview.status = "completed"
	db.commit()
	return {"message": "Interview marked as completed"}


@router.get("/student/my-interviews", response_model=List[StudentMyInterviewOut])
def get_student_interviews(
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_student(current_user):
		raise HTTPException(status_code=403, detail="Only students allowed")

	interviews = (
		db.query(Interview)
		.filter(Interview.student_id == current_user.id)
		.order_by(Interview.date, Interview.time)
		.all()
	)

	return [
		{
			"id": i.id,
			"date": i.date,
			"time": i.time,
			"time_from": i.time_from,
			"time_to": i.time_to,
			"position": i.position,
			"status": i.status,
			"trainer_name": i.trainer.name if i.trainer else "Trainer",
			# Always expose shared deterministic link for scheduled/live booked interviews.
			"join_link": _shared_join_link(i) if i.status in {"scheduled", "live"} else None,
		}
		for i in interviews
	]


@router.get(
	"/trainer/past-interviews",
	response_model=List[PastInterviewOut],
	dependencies=[Depends(require_role("trainer"))],
)
def get_past_interviews(
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	interviews = (
		db.query(Interview)
		.filter(Interview.trainer_id == current_user.id, Interview.status == "completed")
		.order_by(Interview.date.desc(), Interview.time.desc())
		.all()
	)

	return [
		{
			"id": i.id,
			"student_name": i.student.name if i.student else "Unknown",
			"date": i.date,
			"position": i.position,
			"score": i.feedback_score,
			"feedback": i.feedback,
		}
		for i in interviews
	]


@router.get("/trainer/assigned-students", response_model=List[AssignedStudentOut])
def get_assigned_students(
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_trainer(current_user):
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	interviews = (
		db.query(Interview)
		.filter(Interview.trainer_id == current_user.id, Interview.student_id.is_not(None))
		.all()
	)

	seen = set()
	result = []
	for interview in interviews:
		student = interview.student
		if student and student.id not in seen:
			seen.add(student.id)
			result.append(
				{
					"student_id": student.id,
					"name": student.name,
					"email": student.email,
					"next_interview": f"{interview.date} {interview.time}",
				}
			)
	return result


@router.post("/trainer/feedback/{interview_id}")
def submit_feedback(
	interview_id: int,
	data: FeedbackCreate,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_trainer(current_user):
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	interview = (
		db.query(Interview)
		.filter(Interview.id == interview_id, Interview.trainer_id == current_user.id)
		.first()
	)
	if not interview:
		raise HTTPException(status_code=404, detail="Interview not found")
	if interview.status != "completed":
		raise HTTPException(status_code=400, detail="Interview must be completed before giving feedback")
	if interview.feedback is not None:
		raise HTTPException(status_code=400, detail="Feedback already submitted")

	interview.feedback = data.feedback
	interview.feedback_score = data.score
	db.commit()

	return {"message": "Feedback submitted successfully"}


@router.get("/trainer/notifications")
def get_trainer_notifications(
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if not _is_trainer(current_user):
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	notifications = (
		db.query(Notification)
		.filter(Notification.user_id == current_user.id)
		.order_by(Notification.created_at.desc())
		.limit(50)
		.all()
	)

	return [
		{
			"id": n.id,
			"message": n.message,
			"created_at": n.created_at.isoformat() if isinstance(n.created_at, datetime) else str(n.created_at),
		}
		for n in notifications
	]


@router.get("/trainer/student-profile/{student_id}")
def get_student_profile_for_trainer(
	student_id: int,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	if current_user.role != "trainer":
		raise HTTPException(status_code=403, detail="Only trainers allowed")

	# Trainer can only view students assigned via interviews
	assigned = (
		db.query(Interview.id)
		.filter(Interview.trainer_id == current_user.id, Interview.student_id == student_id)
		.first()
	)
	if not assigned:
		raise HTTPException(status_code=403, detail="Student not assigned to this trainer")

	student = db.query(User).filter(User.id == student_id, User.role == "student").first()
	if not student:
		raise HTTPException(status_code=404, detail="Student not found")

	profile = db.query(StudentProfile).filter(StudentProfile.user_id == student_id).first()
	resume = db.query(Resume).filter(Resume.user_id == student_id).first()

	quiz_rows = db.query(QuizResult.percentage).filter(QuizResult.user_id == student_id).all()
	quiz_scores = [row[0] for row in quiz_rows if row and row[0] is not None]
	quiz_avg = round(sum(quiz_scores) / len(quiz_scores), 2) if quiz_scores else None

	return {
		"student": {
			"id": student.id,
			"name": student.name,
			"email": student.email,
		},
		"profile": {
			"university": profile.university if profile else None,
			"college": profile.college if profile else None,
			"course": profile.course if profile else None,
			"branch": profile.branch if profile else None,
			"current_year": profile.current_year if profile else None,
			"graduation_year": profile.graduation_year if profile else None,
			"cgpa": profile.cgpa if profile else None,
			"skills": profile.skills if profile and profile.skills else [],
		},
		"resume": {
			"job_role": resume.job_role if resume else None,
			"key_strength": resume.key_strength if resume else None,
			"domain": resume.domain if resume else None,
			"technical_skills": resume.technical_skills if resume and resume.technical_skills else [],
			"tools": resume.tools if resume and resume.tools else [],
			"internships": resume.internships if resume and resume.internships else [],
			"certifications": resume.certifications if resume and resume.certifications else [],
			"achievements": resume.achievements if resume and resume.achievements else [],
			"languages": resume.languages if resume and resume.languages else [],
			"phone": resume.phone if resume else None,
			"address": resume.address if resume else None,
			"file_path": resume.file_path if resume else None,
		},
		"quiz_avg": quiz_avg,
	}


@router.get("/{interview_id}")
def get_interview_details(
	interview_id: int,
	db: Session = Depends(get_db),
	current_user: User = Depends(get_current_user),
):
	interview = db.query(Interview).filter(Interview.id == interview_id).first()
	if not interview:
		raise HTTPException(status_code=404, detail="Interview not found")

	# Allow participants (trainer or booked student) and admin.
	if current_user.role not in ("admin",):
		if interview.trainer_id != current_user.id and interview.student_id != current_user.id:
			raise HTTPException(status_code=403, detail="Access denied")

	return {
		"id": interview.id,
		"trainerId": interview.trainer_id,
		"studentId": interview.student_id,
		"date": str(interview.date),
		"time": str(interview.time),
		"position": interview.position,
		"status": interview.status,
		"meetingLink": _shared_join_link(interview),
		"questions": interview.notes,
	}
