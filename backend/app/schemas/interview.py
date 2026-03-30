from datetime import date, time
from typing import Optional, List

from pydantic import BaseModel, Field


class UserSummary(BaseModel):
    id: int
    name: str
    email: str
    role: str

    class Config:
        from_attributes = True


class InterviewCreate(BaseModel):
    date: date
    time: Optional[time] = None  # Legacy field
    time_from: Optional[time] = None  # New field for time range start
    time_to: Optional[time] = None    # New field for time range end
    position: str
    notes: Optional[str] = None


class StudentOut(BaseModel):
    id: int
    name: str
    email: str

    class Config:
        from_attributes = True


class InterviewResponse(BaseModel):
    id: int
    trainer_id: int
    student_id: Optional[int] = None
    date: date
    time: Optional[time] = None
    time_from: Optional[time] = None
    time_to: Optional[time] = None
    position: str
    notes: Optional[str] = None
    status: Optional[str] = None
    trainer: Optional[UserSummary] = None
    student: Optional[StudentOut] = None
    join_link: Optional[str] = None

    class Config:
        from_attributes = True


class FeedbackCreate(BaseModel):
    score: int = Field(..., ge=0, le=100)
    feedback: Optional[str] = None


class AssignedStudentOut(BaseModel):
    student_id: int
    name: str
    email: str
    next_interview: str


class PastInterviewOut(BaseModel):
    id: int
    student_name: str
    date: date
    position: str
    score: Optional[int] = None
    feedback: Optional[str] = None

    class Config:
        from_attributes = True


class StudentAvailableSlotOut(BaseModel):
    id: int
    date: date
    time: Optional[time] = None
    time_from: Optional[time] = None
    time_to: Optional[time] = None
    position: str
    trainer_name: str

    class Config:
        from_attributes = True


class StudentBookSlotOut(BaseModel):
    id: int
    date: date
    time: Optional[time] = None
    time_from: Optional[time] = None
    time_to: Optional[time] = None
    position: str
    status: str
    join_link: Optional[str] = None

    class Config:
        from_attributes = True


class StudentMyInterviewOut(BaseModel):
    id: int
    date: date
    time: Optional[time] = None
    time_from: Optional[time] = None
    time_to: Optional[time] = None
    position: str
    status: str
    trainer_name: str
    join_link: Optional[str] = None

    class Config:
        from_attributes = True


class TrainerNotificationOut(BaseModel):
    id: int
    message: str
    created_at: str


class TrainerDashboardOut(BaseModel):
    interviews_today: int
    pending_interviews: int
    completed_interviews: int
    assigned_students_count: int
