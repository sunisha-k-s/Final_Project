from fastapi import APIRouter, Depends, HTTPException, File, UploadFile, Query
from sqlalchemy.orm import Session
from typing import Optional, Dict, Any
from pydantic import BaseModel
import io
import re

from app.dependencies.auth import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.models.student_profile import StudentProfile
from app.models.resume import Resume
from app.services.ai_resume_builder import build_personalized_resume, AIResumeBuilder
from app.data.resume_metadata import (
    LANGUAGES_DATABASE,
    SKILLS_DATABASE,
    get_language_names,
    get_skill_names,
)

router = APIRouter(prefix="/resume", tags=["Resume Builder"])


@router.get("/metadata/languages")
async def get_resume_languages(
    query: str = Query("", description="Optional search query"),
    current_user: User = Depends(get_current_user),
):
    lower_query = query.strip().lower()
    languages = LANGUAGES_DATABASE
    if lower_query:
        languages = [
            lang
            for lang in LANGUAGES_DATABASE
            if lower_query in lang["name"].lower() or lower_query in lang["code"].lower()
        ]

    return {
        "success": True,
        "query": query,
        "languages": sorted(languages, key=lambda item: item["name"].lower()),
        "language_names": get_language_names(),
    }


@router.get("/metadata/skills")
async def get_resume_skills(
    query: str = Query("", description="Optional search query"),
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(get_current_user),
):
    lower_query = query.strip().lower()
    all_skill_names = get_skill_names()

    if lower_query:
        matched = [
            skill for skill in all_skill_names if lower_query in skill.lower()
        ]
    else:
        matched = all_skill_names

    return {
        "success": True,
        "query": query,
        "skills": matched[:limit],
        "categories": [
            {
                "key": key,
                "label": category["label"],
                "icon": category["icon"],
                "count": len(category["skills"]),
            }
            for key, category in SKILLS_DATABASE.items()
        ],
    }

# GET endpoints for retrieving data
@router.get("/primary-details")
async def get_primary_details(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get student registration details (profile + resume data)
    """
    try:
        # Get student profile
        profile = db.query(StudentProfile).filter(
            StudentProfile.user_id == current_user.id
        ).first()
        
        if not profile:
            raise HTTPException(
                status_code=404,
                detail="Student profile not found. Please complete registration first."
            )
        
        # Get resume data
        resume = db.query(Resume).filter(
            Resume.user_id == current_user.id
        ).first()
        
        return {
            "user": {
                "id": current_user.id,
                "name": current_user.name,
                "email": current_user.email,
            },
            "profile": {
                "university": profile.university,
                "college": profile.college,
                "course": profile.course,
                "branch": profile.branch,
                "current_year": profile.current_year,
                "graduation_year": profile.graduation_year,
                "cgpa": profile.cgpa,
                "skills": profile.skills,
            },
            "resume": {
                "id": resume.id if resume else None,
                "phone": resume.phone if resume else None,
                "address": resume.address if resume else None,
                "job_role": resume.job_role if resume else "",
                "domain": resume.domain if resume else "",
                "technical_skills": resume.technical_skills if resume else [],
                "key_strength": resume.key_strength if resume else "",
                "tools": resume.tools if resume else [],
                "internships": resume.internships if resume else [],
                "certifications": resume.certifications if resume else [],
                "achievements": resume.achievements if resume else [],
                "languages": resume.languages if resume else [],
            } if resume else None
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch student details: {str(e)}"
        )

@router.get("/")
async def get_all_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all resumes for the current user
    """
    try:
        resumes = db.query(Resume).filter(
            Resume.user_id == current_user.id
        ).all()
        
        return {
            "success": True,
            "resumes": [
                {
                    "id": r.id,
                    "phone": r.phone,
                    "address": r.address,
                    "job_role": r.job_role,
                    "domain": r.domain,
                    "technical_skills": r.technical_skills,
                    "key_strength": r.key_strength,
                    "tools": r.tools,
                    "internships": r.internships,
                    "certifications": r.certifications,
                    "achievements": r.achievements,
                    "languages": r.languages,
                }
                for r in resumes
            ]
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch resumes: {str(e)}"
        )

class BuildResumeRequest(BaseModel):
    job_title: Optional[str] = None
    job_description: Optional[str] = None
    student_data: Optional[Dict[str, Any]] = None

class SaveResumeRequest(BaseModel):
    phone: Optional[str] = None
    address: Optional[str] = None
    job_role: Optional[str] = None
    domain: Optional[str] = None
    technical_skills: Optional[list] = []
    key_strength: Optional[str] = None
    tools: Optional[list] = []
    internships: Optional[list] = []
    certifications: Optional[list] = []
    achievements: Optional[list] = []
    languages: Optional[list] = []

class ResumeBuildResponse(BaseModel):
    success: bool
    resume: Optional[Dict[str, Any]] = None
    error: Optional[str] = None

@router.post("/")
async def save_resume(
    resume_data: SaveResumeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Save or update resume data for the current user
    """
    try:
        # Get or create resume
        resume = db.query(Resume).filter(
            Resume.user_id == current_user.id
        ).first()
        
        if not resume:
            # Create new resume
            resume = Resume(
                user_id=current_user.id,
                phone=resume_data.phone,
                address=resume_data.address,
                job_role=resume_data.job_role,
                domain=resume_data.domain,
                technical_skills=resume_data.technical_skills,
                key_strength=resume_data.key_strength,
                tools=resume_data.tools,
                internships=resume_data.internships,
                certifications=resume_data.certifications,
                achievements=resume_data.achievements,
                languages=resume_data.languages,
            )
            db.add(resume)
        else:
            # Update existing resume
            resume.phone = resume_data.phone
            resume.address = resume_data.address
            resume.job_role = resume_data.job_role
            resume.domain = resume_data.domain
            resume.technical_skills = resume_data.technical_skills
            resume.key_strength = resume_data.key_strength
            resume.tools = resume_data.tools
            resume.internships = resume_data.internships
            resume.certifications = resume_data.certifications
            resume.achievements = resume_data.achievements
            resume.languages = resume_data.languages
        
        db.commit()
        db.refresh(resume)
        
        return {
            "success": True,
            "message": "Resume saved successfully",
            "resume": {
                "id": resume.id,
                "phone": resume.phone,
                "address": resume.address,
                "job_role": resume.job_role,
                "domain": resume.domain,
                "technical_skills": resume.technical_skills,
                "key_strength": resume.key_strength,
                "tools": resume.tools,
                "internships": resume.internships,
                "certifications": resume.certifications,
                "achievements": resume.achievements,
                "languages": resume.languages,
            }
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail=f"Failed to save resume: {str(e)}"
        )


@router.post("/build", response_model=ResumeBuildResponse)
async def build_resume(
    request: BuildResumeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Build a personalized resume based on student data and job requirements
    """
    try:
        # Validate input
        if not request.job_title and not request.job_description:
            raise HTTPException(
                status_code=400,
                detail="Please provide either Job Title or Job Description"
            )
        
        # Fetch student data if not provided
        student_data = request.student_data
        if not student_data:
            # Get profile from database
            profile = db.query(StudentProfile).filter(
                StudentProfile.user_id == current_user.id
            ).first()
            
            resume = db.query(Resume).filter(
                Resume.user_id == current_user.id
            ).first()
            
            # Build student data from database
            student_data = {
                "name": current_user.name,
                "email": current_user.email,
                "phone": resume.phone if resume else None,
                "summary": resume.key_strength if resume else "",
                "technical_skills": resume.technical_skills if resume else [],
                "internships": resume.internships if resume else [],
                "certifications": resume.certifications if resume else [],
                "achievements": resume.achievements if resume else [],
                "languages": resume.languages if resume else [],
                "tools": resume.tools if resume else [],
                "university": profile.university if profile else None,
                "course": profile.course if profile else None,
                "branch": profile.branch if profile else None,
                "cgpa": profile.cgpa if profile else None,
            }
        
        # Build resume using AI
        personalized_resume = build_personalized_resume(
            student_data=student_data,
            job_title=request.job_title,
            jd_content=request.job_description
        )
        
        return ResumeBuildResponse(
            success=True,
            resume=personalized_resume
        )
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Resume building failed: {str(e)}"
        )

@router.post("/upload-jd")
async def upload_job_description(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    Upload and parse job description file (PDF, DOCX, TXT)
    """
    try:
        # Read file content
        content = await file.read()
        
        # For now, assume text file
        # In production, you'd use libraries like PyPDF2, python-docx
        jd_text = content.decode('utf-8')
        
        # Parse JD using AI
        parsed_jd = AIResumeBuilder.parse_jd_file(jd_text, file.content_type)
        
        return {
            "success": True,
            "parsed_data": parsed_jd
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to parse JD: {str(e)}"
        )

@router.post("/analyze-match")
async def analyze_job_match(
    request: BuildResumeRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Analyze how well the student matches the job
    """
    try:
        # Parse JD if provided as text
        job_data = {}
        if request.job_description:
            job_data = AIResumeBuilder.parse_jd_file(request.job_description, "text")
        else:
            job_data = {"job_title": request.job_title, "required_skills": []}
        
        # Analyze match
        analysis = AIResumeBuilder.analyze_student_profile(
            request.student_data or {},
            job_data
        )
        
        return {
            "success": True,
            "analysis": analysis
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Analysis failed: {str(e)}"
        )

@router.post("/generate-summary")
async def generate_professional_summary(
    request: BuildResumeRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Generate a unique professional summary based on job title and student skills
    This endpoint generates multiple unique variations
    """
    try:
        job_title = request.job_title or "Professional"
        skills = request.student_data.get('technical_skills', []) if request.student_data else []
        achievements = request.student_data.get('achievements', []) if request.student_data else []
        
        # Generate unique summaries with different styles
        import random
        
        summary_templates = [
            # Template 1: Achievement-focused
            f"Results-driven {job_title} with expertise in {', '.join(skills[:2]) if skills else 'cutting-edge technologies'}. Proven track record of delivering high-impact solutions and driving innovation. Passionate about continuous learning and technical excellence.",
            
            # Template 2: Skills-focused
            f"Skilled {job_title} proficient in {', '.join(skills[:3]) if len(skills) >= 3 else ', '.join(skills) if skills else 'modern development practices'}. Strong problem-solving abilities and collaborative mindset. Committed to building scalable and maintainable solutions.",
            
            # Template 3: Impact-focused
            f"Innovative {job_title} dedicated to creating impactful digital solutions. Experienced with {skills[0] if skills else 'full-stack technologies'} and emerging technologies. Focused on writing clean code and mentoring team members.",
            
            # Template 4: Growth-focused
            f"Enthusiastic {job_title} with expertise in {', '.join(skills[:2]) if skills else 'software development'}. Quick learner with strong analytical skills and passion for solving complex problems. Eager to contribute to challenging projects and grow professionally.",
            
            # Template 5: Professional-focused
            f"Professional {job_title} with demonstrated competency in {', '.join(skills[:3]) if len(skills) >= 3 else ', '.join(skills) if skills else 'software engineering'}. Dedicated to delivering quality code and maintaining best practices. Strong communicator with excellent problem-solving skills.",
        ]
        
        # Select a random template for variety
        selected_summary = random.choice(summary_templates)
        
        return {
            "success": True,
            "professional_summary": selected_summary,
            "message": f"Generated unique professional summary for {job_title}"
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate summary: {str(e)}"
        )

class EnhanceProjectDescriptionRequest(BaseModel):
    title: str
    description: str
    technologies: Optional[list] = []
    job_title: Optional[str] = None
    required_skills: Optional[list] = None
    previous_enhanced_description: Optional[str] = ""
    generation_count: Optional[int] = 1

class EnhanceInternshipDescriptionRequest(BaseModel):
    company: Optional[str] = None
    position: Optional[str] = None
    duration: Optional[str] = None
    description: str
    job_title: Optional[str] = None
    required_skills: Optional[list] = None
    previous_enhanced_description: Optional[str] = ""
    generation_count: Optional[int] = 1

class EnhanceAchievementRequest(BaseModel):
    achievement: str
    job_title: Optional[str] = None
    required_skills: Optional[list] = None
    previous_enhanced_description: Optional[str] = ""
    generation_count: Optional[int] = 1

@router.post("/enhance-project-description")
async def enhance_project_description(
    request: EnhanceProjectDescriptionRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Enhance project description with ATS-friendly keywords and professional language
    """
    try:
        # Build job data for context
        job_data = {
            "job_title": request.job_title or "Software Developer",
            "required_skills": request.required_skills or []
        }
        
        # Create project object in expected format
        project = {
            "name": request.title,
            "description": request.description,
            "technologies": request.technologies or []
        }
        
        # Use matched skills or provided required skills
        matched_skills = request.required_skills or ["development", "problem-solving", "engineering"]
        
        previous_text = (request.previous_enhanced_description or "").strip()
        generation_count = max(1, int(request.generation_count or 1))

        def _normalize(value: str) -> str:
            return " ".join((value or "").strip().lower().split())

        def _tokens(value: str) -> set:
            text = (value or "").lower()
            words = re.findall(r"[a-zA-Z0-9+#.-]+", text)
            stop = {
                "the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "with", "by", "from",
                "is", "are", "was", "were", "be", "this", "that", "it", "as", "at", "into", "using",
            }
            return {w for w in words if len(w) > 2 and w not in stop}

        def _overlap_ratio(source: str, candidate: str) -> float:
            s_tokens = _tokens(source)
            c_tokens = _tokens(candidate)
            if not s_tokens:
                return 1.0
            return len(s_tokens.intersection(c_tokens)) / max(len(s_tokens), 1)

        def _contains_keyword_terms(candidate: str) -> bool:
            candidate_tokens = _tokens(candidate)
            source_terms = [
                *[str(t) for t in (request.technologies or [])],
                *[str(t) for t in (matched_skills or [])[:8]],
            ]
            normalized_terms = []
            for term in source_terms:
                split = re.findall(r"[a-zA-Z0-9+#.-]+", term.lower())
                normalized_terms.extend([s for s in split if len(s) > 2])

            if not normalized_terms:
                return True

            hits = sum(1 for token in set(normalized_terms) if token in candidate_tokens)
            return hits >= 2

        def _split_sentences(text: str) -> list:
            merged = re.sub(r"\s+", " ", (text or "").replace("\n", " ")).strip()
            if not merged:
                return []
            parts = re.split(r"(?<=[.!?])\s+", merged)
            return [p.strip() for p in parts if p.strip()]

        def _enforce_sentence_length(text: str) -> str:
            sentences = _split_sentences(text)

            if len(sentences) > 4:
                sentences = sentences[:4]

            if len(sentences) < 3:
                filler = [
                    "Optimized implementation quality with clear, ATS-friendly technical wording.",
                    "Maintained original project scope while emphasizing relevant engineering impact.",
                ]
                for extra in filler:
                    if len(sentences) >= 3:
                        break
                    if extra not in sentences:
                        sentences.append(extra)

            return " ".join(sentences)

        def _fallback_variant(variant_seed: int = 1) -> str:
            tech_terms = ", ".join((request.technologies or [])[:3])
            keyword_terms = ", ".join((matched_skills or [])[:3])
            role_text = request.title or "the project"

            variants = [
                (
                    (f"Developed {role_text}" + (f" using {tech_terms}" if tech_terms else "") + " and delivered the core features described in the original project summary. ")
                    + (f"Integrated {keyword_terms} to strengthen ATS keyword alignment and technical readability. " if keyword_terms else "Improved ATS keyword alignment and technical readability with professional, impact-focused language. ")
                    + "Maintained original scope and intent while refining phrasing for resume presentation."
                ),
                (
                    (f"Implemented {role_text}" + (f" with {tech_terms}" if tech_terms else "") + " to preserve the same functionality while improving resume clarity. ")
                    + (f"Applied {keyword_terms} terminology to make technical impact more ATS-searchable. " if keyword_terms else "Applied industry-standard technical terminology to make project impact more ATS-searchable. ")
                    + "Retained the original project meaning and feature coverage with concise professional wording."
                ),
                (
                    (f"Engineered {role_text}" + (f" on {tech_terms}" if tech_terms else "") + " and documented the same core outcomes from the original description. ")
                    + (f"Highlighted {keyword_terms} to improve keyword relevance for ATS screening. " if keyword_terms else "Highlighted relevant technical concepts to improve keyword relevance for ATS screening. ")
                    + "Kept project scope unchanged while enhancing readability and impact-focused phrasing."
                ),
            ]

            return variants[(max(1, variant_seed) - 1) % len(variants)]

        # Try multiple times to avoid same wording when user regenerates.
        candidate_text = ""
        original_norm = _normalize(request.description)
        previous_norm = _normalize(previous_text)

        for attempt in range(5):
            generated = AIResumeBuilder.generate_project_description_variant(
                project=project,
                job_data=job_data,
                matched_skills=matched_skills,
                previous_enhanced_description=previous_text,
                generation_count=generation_count + attempt,
            )
            candidate_text = (generated or "").strip()
            candidate_text = _enforce_sentence_length(candidate_text)
            candidate_norm = _normalize(candidate_text)
            overlap = _overlap_ratio(request.description, candidate_text)
            has_keywords = _contains_keyword_terms(candidate_text)
            prev_overlap = _overlap_ratio(previous_text, candidate_text) if previous_text else 0.0
            sentence_count = len(_split_sentences(candidate_text))

            # Accept only if different from original and previous enhanced versions.
            if (
                candidate_norm
                and candidate_norm != original_norm
                and (not previous_norm or candidate_norm != previous_norm)
                and overlap >= 0.25
                and overlap <= 0.90
                and has_keywords
                and sentence_count >= 3
                and sentence_count <= 4
                and (not previous_text or prev_overlap < 0.85)
            ):
                break

        # Guarantee a different output if model still returns near-identical text.
        final_norm = _normalize(candidate_text)
        if (
            not final_norm
            or final_norm == original_norm
            or (previous_norm and final_norm == previous_norm)
        ):
            chosen = ""
            for offset in range(1, 5):
                variant = _enforce_sentence_length(_fallback_variant(generation_count + offset))
                variant_norm = _normalize(variant)
                if (
                    variant_norm
                    and variant_norm != original_norm
                    and (not previous_norm or variant_norm != previous_norm)
                ):
                    chosen = variant
                    break

            candidate_text = chosen or _enforce_sentence_length(_fallback_variant(generation_count + 7))

        if candidate_text:
            return {
                "success": True,
                "original_description": request.description,
                "enhanced_description": candidate_text,
                "generation_count": generation_count,
                "message": "Project description enhanced with ATS-friendly keywords"
            }
        else:
            return {
                "success": False,
                "detail": "Failed to enhance project description"
            }
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to enhance project description: {str(e)}"
        )

@router.post("/enhance-internship-description")
async def enhance_internship_description(
    request: EnhanceInternshipDescriptionRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Enhance internship/work experience description with ATS-friendly wording.
    """
    try:
        job_data = {
            "job_title": request.job_title or "Software Developer",
            "required_skills": request.required_skills or []
        }

        internship = {
            "company": request.company or "Company",
            "position": request.position or "Intern",
            "duration": request.duration or "",
            "description": request.description,
        }

        matched_skills = request.required_skills or ["development", "problem-solving", "engineering"]
        previous_text = (request.previous_enhanced_description or "").strip()
        generation_count = max(1, int(request.generation_count or 1))

        def _normalize(value: str) -> str:
            return " ".join((value or "").strip().lower().split())

        def _tokens(value: str) -> set:
            text = (value or "").lower()
            words = re.findall(r"[a-zA-Z0-9+#.-]+", text)
            stop = {
                "the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "with", "by", "from",
                "is", "are", "was", "were", "be", "this", "that", "it", "as", "at", "into", "using",
            }
            return {w for w in words if len(w) > 2 and w not in stop}

        def _overlap_ratio(source: str, candidate: str) -> float:
            s_tokens = _tokens(source)
            c_tokens = _tokens(candidate)
            if not s_tokens:
                return 1.0
            return len(s_tokens.intersection(c_tokens)) / max(len(s_tokens), 1)

        def _contains_keyword_terms(candidate: str) -> bool:
            candidate_tokens = _tokens(candidate)
            source_terms = [
                *[str(t) for t in (matched_skills or [])[:8]],
                str(request.position or ""),
                str(request.company or ""),
            ]
            normalized_terms = []
            for term in source_terms:
                split = re.findall(r"[a-zA-Z0-9+#.-]+", term.lower())
                normalized_terms.extend([s for s in split if len(s) > 2])
            if not normalized_terms:
                return True
            hits = sum(1 for token in set(normalized_terms) if token in candidate_tokens)
            return hits >= 2

        def _split_sentences(text: str) -> list:
            merged = re.sub(r"\s+", " ", (text or "").replace("\n", " ")).strip()
            if not merged:
                return []
            parts = re.split(r"(?<=[.!?])\s+", merged)
            return [p.strip() for p in parts if p.strip()]

        def _enforce_sentence_length(text: str) -> str:
            sentences = _split_sentences(text)
            if len(sentences) > 4:
                sentences = sentences[:4]
            if len(sentences) < 3:
                fillers = [
                    "Improved execution quality with ATS-friendly technical language.",
                    "Maintained original responsibilities while clarifying impact.",
                ]
                for extra in fillers:
                    if len(sentences) >= 3:
                        break
                    if extra not in sentences:
                        sentences.append(extra)
            return " ".join(sentences)

        def _fallback_variant(seed: int = 1) -> str:
            title = request.position or "Intern"
            company = request.company or "Company"
            keyword_terms = ", ".join((matched_skills or [])[:3])
            variants = [
                f"Implemented core responsibilities as {title} at {company}, delivering tasks aligned with the original experience summary. Integrated {keyword_terms if keyword_terms else 'relevant technical skills'} to improve ATS keyword relevance. Maintained original scope while refining impact-focused wording.",
                f"Developed and executed assigned work as {title} at {company} while preserving the same responsibilities from the original description. Applied {keyword_terms if keyword_terms else 'industry-standard engineering terminology'} for ATS-friendly readability. Kept content concise, professional, and role-aligned.",
                f"Engineered deliverables as {title} at {company} based on the original internship scope and outcomes. Used {keyword_terms if keyword_terms else 'relevant role keywords'} to strengthen technical discoverability in ATS screening. Clarified impact language without changing factual experience details.",
            ]
            return variants[(max(1, seed) - 1) % len(variants)]

        candidate_text = ""
        original_norm = _normalize(request.description)
        previous_norm = _normalize(previous_text)

        for attempt in range(5):
            generated = AIResumeBuilder.generate_internship_description_variant(
                internship=internship,
                job_data=job_data,
                matched_skills=matched_skills,
                previous_enhanced_description=previous_text,
                generation_count=generation_count + attempt,
            )
            candidate_text = _enforce_sentence_length((generated or "").strip())
            candidate_norm = _normalize(candidate_text)
            overlap = _overlap_ratio(request.description, candidate_text)
            has_keywords = _contains_keyword_terms(candidate_text)
            prev_overlap = _overlap_ratio(previous_text, candidate_text) if previous_text else 0.0
            sentence_count = len(_split_sentences(candidate_text))

            if (
                candidate_norm
                and candidate_norm != original_norm
                and (not previous_norm or candidate_norm != previous_norm)
                and overlap >= 0.25
                and overlap <= 0.90
                and has_keywords
                and sentence_count >= 3
                and sentence_count <= 4
                and (not previous_text or prev_overlap < 0.85)
            ):
                break

        final_norm = _normalize(candidate_text)
        if (
            not final_norm
            or final_norm == original_norm
            or (previous_norm and final_norm == previous_norm)
        ):
            chosen = ""
            for offset in range(1, 5):
                variant = _enforce_sentence_length(_fallback_variant(generation_count + offset))
                variant_norm = _normalize(variant)
                if (
                    variant_norm
                    and variant_norm != original_norm
                    and (not previous_norm or variant_norm != previous_norm)
                ):
                    chosen = variant
                    break
            candidate_text = chosen or _enforce_sentence_length(_fallback_variant(generation_count + 7))

        return {
            "success": True,
            "original_description": request.description,
            "enhanced_description": candidate_text,
            "generation_count": generation_count,
            "message": "Internship description enhanced with ATS-friendly keywords"
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to enhance internship description: {str(e)}"
        )

@router.post("/enhance-achievement")
async def enhance_achievement(
    request: EnhanceAchievementRequest,
    current_user: User = Depends(get_current_user)
):
    """
    Enhance a single achievement statement for ATS-friendly resume bullets.
    """
    try:
        base_achievement = (request.achievement or "").strip()

        job_data = {
            "job_title": request.job_title or "Software Developer",
            "required_skills": request.required_skills or []
        }

        previous_text = (request.previous_enhanced_description or "").strip()
        generation_count = max(1, int(request.generation_count or 1))

        def _normalize(value: str) -> str:
            return " ".join((value or "").strip().lower().split())

        def _tokens(value: str) -> set:
            words = re.findall(r"[a-zA-Z0-9+#.-]+", (value or "").lower())
            stop = {
                "the", "a", "an", "and", "or", "to", "for", "of", "in", "on", "with", "by", "from",
                "is", "are", "was", "were", "be", "this", "that", "it", "as", "at", "into", "using",
            }
            return {w for w in words if len(w) > 2 and w not in stop}

        def _overlap_ratio(source: str, candidate: str) -> float:
            s_tokens = _tokens(source)
            c_tokens = _tokens(candidate)
            if not s_tokens:
                return 1.0
            return len(s_tokens.intersection(c_tokens)) / max(len(s_tokens), 1)

        def _split_points(text: str) -> list:
            raw = [seg.strip() for seg in re.split(r"\n+|(?<=[.!?])\s+", text or "") if seg.strip()]
            cleaned = [re.sub(r"^[\-•\*\d\.)\s]+", "", seg).strip() for seg in raw]
            return [seg for seg in cleaned if seg]

        def _fallback_variant(seed: int = 1) -> str:
            keywords = ", ".join((request.required_skills or [])[:3])
            points = _split_points(base_achievement)
            if not points:
                variants = [
                    f"Delivered a measurable achievement by applying {keywords if keywords else 'relevant technical skills'} with consistent execution quality and clear business impact.",
                    f"Implemented a high-impact achievement using {keywords if keywords else 'industry-standard engineering practices'} to improve outcomes and strengthen role alignment.",
                    f"Optimized achievement outcomes through structured problem-solving and {keywords if keywords else 'strong technical execution'} while maintaining professional delivery standards.",
                ]
                return variants[(max(1, seed) - 1) % len(variants)]

            verbs = ["Delivered", "Implemented", "Optimized", "Engineered", "Led"]
            start = (max(1, seed) - 1) % len(verbs)
            rotated = verbs[start:] + verbs[:start]

            lines = []
            for idx, point in enumerate(points[:3]):
                verb = rotated[idx % len(rotated)]
                if idx == 1 and keywords:
                    lines.append(f"{verb} {point.lower()} by applying {keywords}.")
                else:
                    lines.append(f"{verb} {point.lower()} with clear, impact-focused execution.")

            while len(lines) < 3:
                extra = f"Demonstrated strong ownership and professional delivery aligned with {keywords if keywords else 'role requirements'}."
                if extra not in lines:
                    lines.append(extra)

            return " ".join(lines)

        candidate_text = ""
        original_norm = _normalize(base_achievement)
        previous_norm = _normalize(previous_text)

        for attempt in range(5):
            generated_list = AIResumeBuilder.generate_achievement_bullets([base_achievement], job_data)
            generated = generated_list[0] if generated_list else ""
            candidate_text = re.sub(r"\s+", " ", (generated or "").strip())
            candidate_norm = _normalize(candidate_text)
            overlap = _overlap_ratio(base_achievement, candidate_text)

            if (
                candidate_norm
                and candidate_norm != original_norm
                and (not previous_norm or candidate_norm != previous_norm)
                and overlap < 0.92
            ):
                break

        final_norm = _normalize(candidate_text)
        if (
            not final_norm
            or final_norm == original_norm
            or (previous_norm and final_norm == previous_norm)
        ):
            chosen = ""
            for offset in range(1, 5):
                variant = _normalize(_fallback_variant(generation_count + offset))
                if variant and variant != original_norm and (not previous_norm or variant != previous_norm):
                    chosen = _fallback_variant(generation_count + offset)
                    break
            candidate_text = chosen or _fallback_variant(generation_count + 7)

        return {
            "success": True,
            "original_achievement": base_achievement,
            "enhanced_achievement": candidate_text,
            "generation_count": generation_count,
            "message": "Achievement enhanced with ATS-friendly wording"
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to enhance achievement: {str(e)}"
        )