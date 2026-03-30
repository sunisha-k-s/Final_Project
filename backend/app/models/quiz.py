from datetime import datetime

from sqlalchemy import Column, Integer, String, DateTime
from sqlalchemy.orm import relationship
from app.database.base import Base


class Quiz(Base):
    __tablename__ = "quizzes"

    id = Column(Integer, primary_key=True, index=True)

    company = Column(String, nullable=False)
    track = Column(String, nullable=False)
    exam_type = Column(String, nullable=False)
    category = Column(String, nullable=False)
    topic = Column(String, nullable=False)
    difficulty = Column(String, nullable=False)
    question_type = Column(String, nullable=False, default="MCQ")
    question_count = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)

    results = relationship("QuizResult", back_populates="quiz")

    @property
    def title(self) -> str:
        # Backward-compatible display label for legacy admin/frontend reads.
        return f"{self.company} - {self.topic} ({self.difficulty})"
