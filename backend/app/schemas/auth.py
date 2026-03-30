from pydantic import BaseModel, Field
from typing import List, Optional

# detect pydantic v2 at import time
try:
    from pydantic import ConfigDict  # type: ignore
    _PYDANTIC_V2 = True
except Exception:
    _PYDANTIC_V2 = False


class RegisterSchema(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    password: str
    role: Optional[str] = "student"

    # Student fields
    university: Optional[str] = None
    college: Optional[str] = None
    course: Optional[str] = None
    branch: Optional[str] = None
    ktu_id: Optional[str] = Field(default=None, alias="ktuId")

    current_year: Optional[str] = Field(default=None, alias="currentYear")
    graduation_year: Optional[int] = Field(default=None, alias="graduationYear")
    cgpa: Optional[float] = None
    skills: List[str] = Field(default_factory=list)

    # Trainer fields
    qualification: Optional[str] = None
    designation: Optional[str] = None
    expertise: Optional[str] = None
    experience: Optional[str] = None
    organization: Optional[str] = None


class LoginSchema(BaseModel):
    email: str
    password: str
