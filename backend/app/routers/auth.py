from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import hashlib

from app.schemas.auth import RegisterSchema, LoginSchema
from app.models.user import User
from app.models.student_profile import StudentProfile
from app.database.session import get_db
from app.core.security import hash_password, verify_password
from app.core.config import create_token

router = APIRouter(tags=["Auth"])


def _legacy_password_match(plain_password: str, stored_password: str) -> bool:
    """Support legacy rows where password may be plain text or SHA-256 hex."""
    if not stored_password:
        return False

    raw_pw = plain_password or ""
    normalized_pw = raw_pw.strip()
    candidates = list(dict.fromkeys([raw_pw, normalized_pw]))

    for candidate in candidates:
        if candidate and candidate == stored_password:
            return True

        sha256_hex = hashlib.sha256(candidate.encode("utf-8")).hexdigest()
        if sha256_hex == stored_password:
            return True

    return False

# =========================
# REGISTER
# =========================
@router.post("/register", status_code=status.HTTP_201_CREATED)
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    email = (data.email or "").strip().lower()
    role = (data.role or "student").strip().lower()

    if role not in {"student", "trainer"}:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Role must be either 'student' or 'trainer'"
        )

    # 1️⃣ Check if email already exists
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already exists"
        )

    try:
        skills: List[str] = data.skills or []

        # 2️⃣ Create user
        new_user = User(
            name=data.name,
            email=email,
            password_hash=hash_password(data.password),
            role=role,
            is_approved=True if role == "student" else False,
        )

        if role == "trainer":
            new_user.trainer_details = {
                "qualification": data.qualification,
                "designation": data.designation,
                "expertise": data.expertise,
                "experience": data.experience,
                "organization": data.organization,
            }

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        # 3️⃣ Student-specific records
        if role == "student":
            required = [
                data.university,
                data.college,
                data.course,
                data.branch,
                data.current_year,
                data.graduation_year,
                data.cgpa,
            ]
            if any(v is None or v == "" for v in required):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Missing required student academic fields"
                )

            profile = StudentProfile(
                user_id=new_user.id,
                university=data.university,
                college=data.college,
                course=data.course,
                branch=data.branch,
                ktu_id=data.ktu_id,
                current_year=data.current_year,
                graduation_year=int(data.graduation_year),
                cgpa=float(data.cgpa),
                skills=skills,
            )
            db.add(profile)
            db.commit()

            # 4️⃣ Create an initial resume record so resume page can pre-fill.
            # Older PostgreSQL schemas may not yet have all resume columns;
            # registration should still succeed in that case.
            try:
                from app.models.resume import Resume

                resume = Resume(
                    user_id=new_user.id,
                    phone=data.phone,
                    technical_skills=skills,
                    key_strength="",
                    tools=[],
                    internships=[],
                    certifications=[],
                    achievements=[],
                    languages=[],
                )
                db.add(resume)
                db.commit()
            except Exception:
                db.rollback()

    except Exception as e:
        db.rollback()
        # Show backend error for debugging (mask in production)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Registration failed: {e}"
        )

    return {
        "message": "Registered successfully",
        "user": {
            "id": new_user.id,
            "name": new_user.name,
            "email": new_user.email,
            "role": new_user.role,
        }
    }


# =========================
# LOGIN
# =========================
@router.post("/login")
def login(data: LoginSchema, db: Session = Depends(get_db)):
    email = (data.email or "").strip().lower()

    # Debug: log login attempts (will appear in uvicorn output)
    print(f"[auth.login] attempt for email={email}")
    user = db.query(User).filter(User.email == email).first()

    if not user:
        print(f"[auth.login] user not found for email={email}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    verified = verify_password(data.password, user.password_hash)

    # Compatibility path: some legacy records store plain/SHA-256 passwords.
    # On successful legacy match, upgrade to pbkdf2 hash transparently.
    if not verified and _legacy_password_match(data.password, user.password_hash):
        user.password_hash = hash_password(data.password)
        db.commit()
        verified = True

    print(f"[auth.login] user found id={user.id} role={user.role} verify_password={verified}")

    if not verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )

    access_token = create_token(
        data={"user_id": user.id, "role": user.role}
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }
