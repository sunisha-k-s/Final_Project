from sqlalchemy import Column, Integer, String, Boolean
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from app.database.base import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)
    # Keep attribute name used by app code, but bind it to legacy DB column name.
    password_hash = Column("password", String, nullable=False)
    role = Column(String, nullable=False, default="student")
    academic_details = Column(JSONB, nullable=True)
    trainer_details = Column(JSONB, nullable=True)
    is_approved = Column(Boolean, nullable=True)

    student_profile = relationship(
        "StudentProfile",
        back_populates="user",
        uselist=False
    )

    resume = relationship(
        "Resume",
        back_populates="user",
        uselist=False
    )
