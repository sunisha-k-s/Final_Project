import os
import json
from dotenv import load_dotenv
import re
from app.core.gemini_client import call_gemini


class _Response:
    def __init__(self, text: str):
        self.text = text


class _GeminiModelWrapper:
    def __init__(self, model_name: str):
        self.model_name = model_name

    def generate_content(self, prompt: str):
        return _Response(call_gemini(prompt, model=self.model_name))

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")
GENAI_AVAILABLE = bool(api_key)
model = _GeminiModelWrapper("gemini-1.5-flash") if GENAI_AVAILABLE else None


class AIResumeBuilder:
    """
    AI-powered resume builder that creates personalized,
    ATS-friendly resumes based on student data and job requirements
    """
    
    @staticmethod
    def parse_jd_file(file_content: str, file_type: str) -> dict:
        """
        Parse uploaded JD file to extract key information
        """
        prompt = f"""
        Analyze this job description and extract the following information in JSON format:
        
        JOB DESCRIPTION:
        {file_content}
        
        Extract:
        1. job_title: The exact job title
        2. required_skills: List of technical skills mentioned
        3. preferred_skills: List of nice-to-have skills
        4. responsibilities: Key responsibilities (list)
        5. qualifications: Required qualifications (list)
        6. experience_level: Years of experience needed
        7. key_requirements: Main requirements (list)
        8. company_culture: Any culture/values mentioned
        9. industry: Industry sector
        
        Return ONLY valid JSON in this exact format:
        {{
            "job_title": "",
            "required_skills": [],
            "preferred_skills": [],
            "responsibilities": [],
            "qualifications": [],
            "experience_level": "",
            "key_requirements": [],
            "company_culture": "",
            "industry": ""
        }}
        """
        
        # Check if AI service is available
        if not GENAI_AVAILABLE:
            return {
                "job_title": "",
                "required_skills": [],
                "preferred_skills": [],
                "responsibilities": [],
                "qualifications": [],
                "experience_level": "",
                "key_requirements": [],
                "company_culture": "",
                "industry": ""
            }
        
        try:
            response = model.generate_content(prompt)
            cleaned = response.text.strip().replace("```json", "").replace("```", "")
            return json.loads(cleaned)
        except Exception as e:
            print(f"Error parsing JD: {e}")
            return {
                "job_title": "",
                "required_skills": [],
                "preferred_skills": [],
                "responsibilities": [],
                "qualifications": [],
                "experience_level": "",
                "key_requirements": [],
                "company_culture": "",
                "industry": ""
            }
    
    @staticmethod
    def analyze_student_profile(student_data: dict, job_data: dict) -> dict:
        """
        Analyze student profile against job requirements
        """
        prompt = f"""
        Analyze this student's profile against the job requirements:
        
        JOB REQUIREMENTS:
        {json.dumps(job_data, indent=2)}
        
        STUDENT PROFILE:
        {json.dumps(student_data, indent=2)}
        
        Perform analysis and return:
        1. matched_skills: Skills from student that match job requirements
        2. missing_skills: Required skills student doesn't have
        3. skill_gap_analysis: Detailed analysis of gaps
        4. strength_areas: Areas where student excels
        5. improvement_suggestions: How to bridge gaps
        6. match_percentage: Overall match score (0-100)
        
        Return STRICT JSON format:
        {{
            "matched_skills": [],
            "missing_skills": [],
            "skill_gap_analysis": "",
            "strength_areas": [],
            "improvement_suggestions": [],
            "match_percentage": 0
        }}
        """
        
        # Check if AI service is available
        if not GENAI_AVAILABLE:
            return {
                "matched_skills": [],
                "missing_skills": [],
                "skill_gap_analysis": "AI service not configured",
                "strength_areas": [],
                "improvement_suggestions": [],
                "match_percentage": 50
            }
        
        try:
            response = model.generate_content(prompt)
            cleaned = response.text.strip().replace("```json", "").replace("```", "")
            return json.loads(cleaned)
        except Exception as e:
            print(f"Error analyzing profile: {e}")
            return {
                "matched_skills": [],
                "missing_skills": [],
                "skill_gap_analysis": "",
                "strength_areas": [],
                "improvement_suggestions": [],
                "match_percentage": 50
            }
    
    @staticmethod
    def generate_ats_optimized_summary(student_data: dict, job_data: dict, analysis: dict) -> str:
        """
        Generate ATS-optimized professional summary
        """
        prompt = f"""
        Create a powerful, ATS-optimized professional summary for this student:
        
        JOB TITLE: {job_data.get('job_title', '')}
        COMPANY CULTURE: {job_data.get('company_culture', '')}
        
        STUDENT INFO:
        - Current Summary: {student_data.get('summary', '')}
        - Key Skills: {', '.join(student_data.get('technical_skills', []))}
        - Years of Experience: {student_data.get('total_experience', 'Fresher')}
        - Top Achievements: {', '.join(student_data.get('achievements', [])[:3])}
        
        MATCHED SKILLS: {', '.join(analysis.get('matched_skills', []))}
        
        RULES:
        1. Length: 3-4 lines max
        2. Include key matched skills
        3. Quantify achievements where possible
        4. Use strong action verbs
        5. Include years of experience
        6. Match job title and industry keywords
        7. Make it compelling for interviewers
        
        Generate ONLY the summary paragraph, no explanations:
        """
        
        try:
            response = model.generate_content(prompt)
            return response.text.strip()
        except Exception as e:
            print(f"Error generating summary: {e}")
            return student_data.get('summary', '')

    @staticmethod
    def generate_career_objective(student_data: dict, job_data: dict, analysis: dict = None, keywords: list = None) -> str:
        """
        Generate job-focused career objective for ATS resumes
        """
        target_title = job_data.get('job_title', '') or student_data.get('job_objective', '') or 'Software Engineer'
        target_industry = job_data.get('industry', '')
        key_skills = student_data.get('technical_skills', [])[:4]
        previous_objective = str(student_data.get('previous_objective') or student_data.get('job_objective') or '').strip()
        try:
            generation_count = int(student_data.get('objective_generation_count') or 1)
        except (TypeError, ValueError):
            generation_count = 1

        style_variants = [
            "outcome-driven",
            "keyword-rich and impact-focused",
            "project-led with measurable contribution tone",
            "role-aligned with skills-first emphasis",
        ]
        selected_style = style_variants[(generation_count - 1) % len(style_variants)]

        matched_skills = (analysis or {}).get('matched_skills', [])[:4]
        jd_keywords = (keywords or [])[:8]

        project_names = []
        project_tech = []
        for project in student_data.get('projects', []) or []:
            if isinstance(project, dict):
                if project.get('name'):
                    project_names.append(str(project.get('name')).strip())
                techs = project.get('technologies', [])
                if isinstance(techs, str):
                    techs = [t.strip() for t in techs.split(',') if t.strip()]
                if isinstance(techs, list):
                    project_tech.extend([str(t).strip() for t in techs if str(t).strip()])

        project_names = project_names[:2]
        project_tech = list(dict.fromkeys(project_tech))[:5]

        prompt = f"""
        Write a concise ATS-friendly career objective for a resume.

        JOB TITLE: {target_title}
        INDUSTRY: {target_industry}
        STUDENT SKILLS: {', '.join(key_skills)}
        MATCHED SKILLS: {', '.join(matched_skills)}
        JD KEYWORDS: {', '.join(jd_keywords)}
        PROJECTS DONE: {', '.join(project_names)}
        PROJECT TECH USED: {', '.join(project_tech)}
        PREVIOUS OBJECTIVE: {previous_objective}
        OBJECTIVE BUILD ATTEMPT: {generation_count}
        WRITING STYLE: {selected_style}

        Rules:
        1. One sentence only
        2. 22 to 34 words
        3. Must include the target job title
        4. Include at least 2 relevant keywords from JD/matched skills
        5. Mention project/problem-solving impact briefly
        6. Keep it formal and specific
        7. Make it clearly different from PREVIOUS OBJECTIVE wording
        8. Return only objective sentence, no labels
        """

        try:
            response = model.generate_content(prompt)
            objective = response.text.strip().replace("\n", " ")
            objective = re.sub(r"\s+", " ", objective)

            # Guarantee variation if model repeats previous objective
            if previous_objective and objective.lower() == previous_objective.lower():
                focus_terms = matched_skills[:2] or key_skills[:2] or jd_keywords[:2]
                focus_phrase = f" focused on {', '.join(focus_terms)}" if focus_terms else ""
                objective = (
                    f"Seeking a {target_title} role{focus_phrase} to deliver measurable outcomes "
                    f"through scalable project execution and strong problem-solving aligned with ATS keyword priorities."
                )

            return objective
        except Exception as e:
            print(f"Error generating career objective: {e}")
            objective_skills = matched_skills or key_skills
            keyword_pool = [k for k in jd_keywords if isinstance(k, str) and k.strip()]
            selected_keywords = objective_skills[:2] if objective_skills else keyword_pool[:2]
            keyword_phrase = f" focused on {', '.join(selected_keywords)}" if selected_keywords else ""
            project_phrase = f" through projects like {project_names[0]}" if project_names else ""
            tech_phrase = f" using {', '.join(project_tech[:2])}" if project_tech else ""
            industry_phrase = f" in {target_industry}" if target_industry else ""
            return f"Seeking a {target_title} role{industry_phrase}{keyword_phrase} to deliver measurable outcomes{project_phrase}{tech_phrase} with strong problem-solving and engineering execution."

    @staticmethod
    def generate_objective_suggestions(
        student_data: dict,
        job_data: dict,
        analysis: dict = None,
        keywords: list = None,
        base_objective: str = "",
    ) -> list:
        """
        Generate multiple objective suggestions so the user can pick one before preview.
        """
        target_title = job_data.get('job_title', '') or student_data.get('job_objective', '') or 'Software Engineer'
        target_industry = job_data.get('industry', '')
        matched_skills = (analysis or {}).get('matched_skills', [])[:5]
        jd_keywords = (keywords or [])[:8]
        try:
            generation_count = int(student_data.get('objective_generation_count') or 1)
        except (TypeError, ValueError):
            generation_count = 1

        previous_suggestions = student_data.get('previous_objective_suggestions') or []
        if isinstance(previous_suggestions, str):
            previous_suggestions = [previous_suggestions]
        previous_suggestions = [
            str(item).strip()
            for item in previous_suggestions
            if isinstance(item, str) and item.strip()
        ]

        fallback_base = (base_objective or '').strip() or AIResumeBuilder.generate_career_objective(
            student_data,
            job_data,
            analysis,
            keywords,
        )

        def _normalize_candidates(raw_candidates: list) -> list:
            suggestions = []
            for candidate in raw_candidates:
                if not isinstance(candidate, str):
                    continue
                cleaned = re.sub(r"^\s*(?:[-*]|\d+[\.)])\s*", "", candidate).strip()
                cleaned = re.sub(r"\s+", " ", cleaned)
                if not cleaned:
                    continue
                if cleaned[-1] not in ".!?":
                    cleaned = f"{cleaned}."

                wc = len(cleaned.split())
                if wc < 14 or wc > 40:
                    continue

                already_present = any(existing.lower() == cleaned.lower() for existing in suggestions)
                if not already_present:
                    suggestions.append(cleaned)
                if len(suggestions) >= 5:
                    break
            return suggestions

        style_lenses = [
            "achievement-first",
            "skills-first",
            "impact-and-scale",
            "problem-solving and delivery",
            "domain-and-business-value",
        ]
        selected_lens = style_lenses[(generation_count - 1) % len(style_lenses)]

        prompt = f"""
        Generate 5 distinct ATS-friendly career objective options for a resume.

        TARGET ROLE: {target_title}
        INDUSTRY: {target_industry}
        BASE OBJECTIVE: {fallback_base}
        GENERATION ATTEMPT: {generation_count}
        STYLE LENS FOR THIS ATTEMPT: {selected_lens}
        MATCHED SKILLS: {', '.join(matched_skills)}
        JD KEYWORDS: {', '.join(jd_keywords)}
        STUDENT SKILLS: {', '.join(student_data.get('technical_skills', [])[:6])}
        AVOID THESE PREVIOUS OPTIONS: {json.dumps(previous_suggestions[:8])}

        Rules:
        1. Return only a valid JSON array of 5 strings.
        2. Each option must be one sentence between 18 and 34 words.
        3. Include target role title in every option.
        4. Keep each option meaningfully different in tone and wording.
        5. Include at least 2 relevant keywords/skills in each option.
        6. Keep language formal, concise, and measurable-impact oriented.
        """

        try:
            response = model.generate_content(prompt)
            cleaned = response.text.strip().replace("```json", "").replace("```", "")

            parsed = json.loads(cleaned)
            parsed_list = parsed if isinstance(parsed, list) else []
            normalized = _normalize_candidates(parsed_list)
            previous_lower = {item.lower() for item in previous_suggestions}
            normalized = [item for item in normalized if item.lower() not in previous_lower]

            if normalized:
                return normalized
        except Exception as e:
            print(f"Error generating objective suggestions: {e}")

        template_starters = [
            "Eager to contribute as",
            "Seeking to excel as",
            "Driven to deliver value as",
            "Motivated to grow as",
            "Focused on impact as",
        ]
        starter_offset = (generation_count - 1) % len(template_starters)
        starters = template_starters[starter_offset:] + template_starters[:starter_offset]

        template_pool = [
            fallback_base,
            f"{starters[0]} a {target_title} to apply {', '.join((matched_skills or student_data.get('technical_skills', []))[:2]) or 'core engineering'} skills and deliver measurable project impact aligned with organizational goals.",
            f"{starters[1]} a {target_title} by leveraging {', '.join((jd_keywords or matched_skills or student_data.get('technical_skills', []))[:3]) or 'modern development practices'} to build reliable, scalable, and business-focused solutions.",
            f"{starters[2]} a {target_title} by combining strong problem-solving, practical project experience, and expertise in {', '.join((student_data.get('technical_skills', []) or matched_skills)[:2]) or 'software development'} to drive continuous improvement.",
            f"{starters[3]} a {target_title} opportunity to transform requirements into efficient solutions using {', '.join((matched_skills or jd_keywords or student_data.get('technical_skills', []))[:2]) or 'relevant technical skills'} while maintaining high quality and delivery standards.",
        ]

        normalized_templates = _normalize_candidates(template_pool)
        previous_lower = {item.lower() for item in previous_suggestions}
        normalized_templates = [item for item in normalized_templates if item.lower() not in previous_lower]
        if normalized_templates:
            return normalized_templates
        return [fallback_base] if fallback_base else []
    
    @staticmethod
    def enhance_project_descriptions(projects: list, job_data: dict, matched_skills: list) -> list:
        """
        Enhance project descriptions with ATS optimization and impact focus
        """
        enhanced_projects = []
        
        for project in projects:
            if isinstance(project, str):
                project = {"name": "Project", "description": project}
            
            prompt = f"""
            Enhance this project description to be ATS-friendly and impactful:
            
            PROJECT:
            Name: {project.get('name', 'Project')}
            Description: {project.get('description', '')}
            Technologies: {', '.join(project.get('technologies', []))}
            
            JOB CONTEXT:
            Required Skills: {', '.join(job_data.get('required_skills', []))}
            
            KEYWORDS TO INCLUDE: {', '.join(matched_skills)}
            
            RULES:
            1. Start with strong action verbs
            2. Include numbers/metrics (%, $, time saved)
            3. Highlight technologies used
            4. Focus on impact and results
            5. Include relevant keywords
            6. Keep it concise but detailed
            7. Max 2-3 sentences
            
            Generate enhanced description ONLY:
            """
            
            try:
                response = model.generate_content(prompt)
                enhanced_projects.append({
                    "name": project.get('name', 'Project'),
                    "description": response.text.strip(),
                    "technologies": project.get('technologies', [])
                })
            except:
                enhanced_projects.append(project)
        
        return enhanced_projects

    @staticmethod
    def generate_project_description_variant(
        project: dict,
        job_data: dict,
        matched_skills: list,
        previous_enhanced_description: str = "",
        generation_count: int = 1,
    ) -> str:
        """
        Generate an ATS-friendly project description variant and avoid repeating previous wording.
        """
        name = project.get("name", "Project")
        description = project.get("description", "")
        technologies = project.get("technologies", [])
        if isinstance(technologies, str):
            technologies = [t.strip() for t in technologies.split(",") if t.strip()]

        required_skills = job_data.get("required_skills", []) if isinstance(job_data, dict) else []
        title = job_data.get("job_title", "Software Developer") if isinstance(job_data, dict) else "Software Developer"

        # Non-AI fallback that is deterministic and still ATS-oriented.
        if not GENAI_AVAILABLE or model is None:
            skill_terms = ", ".join((matched_skills or required_skills or ["problem solving", "software engineering"])[:3])
            tech_terms = ", ".join(technologies[:3]) if technologies else "modern technologies"
            base = str(description or "").strip()
            if not base:
                return (
                    f"Implemented {name} using {tech_terms} to deliver a production-ready solution.\n"
                    f"Applied {skill_terms} practices to improve maintainability and ATS keyword relevance."
                )
            return (
                f"Implemented {name} using {tech_terms} with an emphasis on scalable development practices.\n"
                f"Enhanced project impact by applying {skill_terms} and clear, ATS-friendly terminology.\n"
                f"{base}"
            )

        prompt = f"""
        Rewrite the project description for an ATS-friendly resume.

        PROJECT NAME: {name}
        ORIGINAL DESCRIPTION: {description}
        TECHNOLOGIES: {', '.join(technologies)}
        TARGET ROLE: {title}
        REQUIRED SKILLS: {', '.join(required_skills)}
        KEYWORDS TO INCLUDE: {', '.join(matched_skills)}
        PREVIOUS ENHANCED VERSION TO AVOID REUSING: {previous_enhanced_description}
        REGENERATION ATTEMPT: {generation_count}

        Strict rules:
        1. Output exactly 3 ATS-ready bullet lines separated by newline characters.
        2. Start each line with a strong action verb (Developed, Implemented, Engineered, Optimized, Designed, Integrated, Automated).
        3. Preserve the SAME core meaning, scope, and features from ORIGINAL DESCRIPTION.
        4. Do NOT invent new modules, outcomes, user counts, percentages, or technologies not in ORIGINAL DESCRIPTION.
        5. If metrics are not present in ORIGINAL DESCRIPTION, use qualitative impact language (improved usability, streamlined workflow, better maintainability).
        6. Include at least 2 relevant ATS keywords from REQUIRED SKILLS/KEYWORDS TO INCLUDE, naturally.
        7. Keep natural language flow and industry-standard terminology.
        8. Do NOT repeat wording from PREVIOUS ENHANCED VERSION; use different phrasing.
        9. Return only the 3-line rewritten description text with no heading.
        """

        try:
            response = model.generate_content(prompt)
            rewritten = str(response.text or "").strip()
            rewritten = "\n".join(
                line.strip()
                for line in rewritten.splitlines()
                if line.strip()
            )
            rewritten = re.sub(r"[ \t]+", " ", rewritten)

            # Guarantee non-empty and reduce exact repeats.
            if not rewritten:
                rewritten = str(description or "").strip()

            if previous_enhanced_description and rewritten.lower() == previous_enhanced_description.strip().lower():
                fallback = (
                    f"Implemented {name} using {', '.join(technologies[:3]) if technologies else 'relevant technologies'} to deliver reliable functionality.\n"
                    f"Optimized implementation quality by applying {', '.join((matched_skills or required_skills)[:2]) if (matched_skills or required_skills) else 'core engineering skills'} in a maintainable architecture.\n"
                    f"Enhanced resume-readiness with ATS-friendly terminology while preserving the original project scope and features."
                )
                return fallback

            return rewritten
        except Exception as e:
            print(f"Error generating project variant: {e}")
            return str(description or "").strip()

    @staticmethod
    def generate_internship_description_variant(
        internship: dict,
        job_data: dict,
        matched_skills: list,
        previous_enhanced_description: str = "",
        generation_count: int = 1,
    ) -> str:
        """
        Generate ATS-friendly internship/work experience description variant.
        """
        company = internship.get("company", "Company")
        position = internship.get("position", "Intern")
        duration = internship.get("duration", "")
        description = internship.get("description", "")

        required_skills = job_data.get("required_skills", []) if isinstance(job_data, dict) else []
        title = job_data.get("job_title", "Software Developer") if isinstance(job_data, dict) else "Software Developer"

        if not GENAI_AVAILABLE or model is None:
            keyword_terms = ", ".join((matched_skills or required_skills or ["problem solving", "software engineering"])[:3])
            base = str(description or "").strip()
            lead = f"Implemented {position} responsibilities at {company}"
            if duration:
                lead += f" during {duration}"
            if not base:
                return (
                    f"{lead} with a focus on production-quality delivery.\n"
                    f"Applied {keyword_terms} to improve technical execution and maintainability.\n"
                    "Collaborated effectively to support business goals and project outcomes."
                )
            return (
                f"{lead}, delivering assigned tasks with consistency and quality.\n"
                f"Applied {keyword_terms} in day-to-day execution to improve workflow clarity and reliability.\n"
                f"{base}"
            )

        prompt = f"""
        Rewrite this internship/work experience description for an ATS-friendly resume.

        COMPANY: {company}
        POSITION: {position}
        DURATION: {duration}
        ORIGINAL DESCRIPTION: {description}
        TARGET ROLE: {title}
        REQUIRED SKILLS: {', '.join(required_skills)}
        KEYWORDS TO INCLUDE: {', '.join(matched_skills)}
        PREVIOUS ENHANCED VERSION TO AVOID REUSING: {previous_enhanced_description}
        REGENERATION ATTEMPT: {generation_count}

        Strict rules:
        1. Output exactly 3 to 4 ATS-ready sentences.
        2. Start each sentence with strong action verbs.
        3. Preserve the same core meaning and responsibilities from ORIGINAL DESCRIPTION.
        4. Do NOT invent new tools, outcomes, or metrics not present in ORIGINAL DESCRIPTION.
        5. Include at least 2 relevant keywords from REQUIRED SKILLS/KEYWORDS TO INCLUDE naturally.
        6. Keep tone professional, concise, and impact-focused.
        7. Do NOT repeat wording from PREVIOUS ENHANCED VERSION.
        8. Return only the rewritten description text.
        """

        try:
            response = model.generate_content(prompt)
            rewritten = str(response.text or "").strip()
            rewritten = "\n".join(
                line.strip()
                for line in rewritten.splitlines()
                if line.strip()
            )
            rewritten = re.sub(r"[ \t]+", " ", rewritten)

            if not rewritten:
                rewritten = str(description or "").strip()

            if previous_enhanced_description and rewritten.lower() == previous_enhanced_description.strip().lower():
                fallback = (
                    f"Implemented key responsibilities as {position} at {company}.\n"
                    f"Applied {', '.join((matched_skills or required_skills)[:2]) if (matched_skills or required_skills) else 'relevant technical skills'} to improve delivery quality and execution clarity.\n"
                    "Maintained original work scope while refining language for ATS resume readability."
                )
                return fallback

            return rewritten
        except Exception as e:
            print(f"Error generating internship variant: {e}")
            return str(description or "").strip()
    
    @staticmethod
    def prioritize_skills_by_job(student_skills: list, job_skills: list) -> list:
        """
        Prioritize skills based on job requirements
        """
        # First list required skills in order
        prioritized = []
        
        # Add matched skills first
        matched = [s for s in student_skills if any(job_skill.lower() in s.lower() for job_skill in job_skills)]
        prioritized.extend(matched)
        
        # Add remaining skills
        remaining = [s for s in student_skills if s not in matched]
        prioritized.extend(remaining)
        
        return prioritized
    
    @staticmethod
    def generate_achievement_bullets(achievements: list, job_data: dict) -> list:
        """
        Convert achievements into powerful bullet points
        """
        enhanced_achievements = []
        
        for achievement in achievements:
            prompt = f"""
            Convert this achievement into a powerful, quantifiable bullet point:
            
            ACHIEVEMENT: {achievement}
            JOB ROLE: {job_data.get('job_title', '')}
            
            RULES:
            1. Start with strong action verb
            2. Add numbers/percentages if possible
            3. Highlight impact
            4. Keep it 1 line
            5. Include relevant keywords
            
            Generate ONLY the enhanced bullet point:
            """
            
            try:
                response = model.generate_content(prompt)
                enhanced_achievements.append(response.text.strip())
            except:
                enhanced_achievements.append(achievement)
        
        return enhanced_achievements
    
    @staticmethod
    def extract_keywords_from_jd(jd_text: str) -> list:
        """
        Extract important keywords from job description
        """
        prompt = f"""
        Extract the most important keywords from this job description:
        
        {jd_text}
        
        Return as JSON array of keywords (technical skills, soft skills, tools, methodologies):
        """
        
        try:
            response = model.generate_content(prompt)
            cleaned = response.text.strip().replace("```json", "").replace("```", "")
            return json.loads(cleaned)
        except:
            return []
    
    @staticmethod
    def calculate_ats_score(resume_data: dict, job_data: dict, keywords: list) -> dict:
        """
        Calculate ATS compatibility score with detailed breakdown
        """
        def normalize_phrase(value: str) -> str:
            cleaned = re.sub(r"\s+", " ", re.sub(r"[^a-z0-9+.#/\- ]", " ", str(value).lower())).strip()
            return cleaned

        def extract_terms(values) -> list:
            terms = []
            if not values:
                return terms
            if isinstance(values, str):
                values = [values]
            if isinstance(values, dict):
                values = list(values.values())

            for item in values:
                if isinstance(item, dict):
                    for nested_val in item.values():
                        terms.extend(extract_terms(nested_val))
                    continue
                if isinstance(item, list):
                    terms.extend(extract_terms(item))
                    continue

                normalized = normalize_phrase(item)
                if normalized and len(normalized) > 1:
                    terms.append(normalized)
            return terms

        def safe_list(value):
            if isinstance(value, list):
                return value
            if isinstance(value, str):
                return [v.strip() for v in value.split(",") if v.strip()]
            return []

        required_skills = extract_terms(job_data.get("required_skills", []))
        preferred_skills = extract_terms(job_data.get("preferred_skills", []))
        job_title = normalize_phrase(job_data.get("job_title", ""))

        jd_terms = set(extract_terms(keywords))
        jd_terms.update(required_skills)
        jd_terms.update(preferred_skills)
        jd_terms.update(extract_terms(job_data.get("key_requirements", [])))
        jd_terms.update(extract_terms(job_data.get("qualifications", [])))

        if job_title:
            jd_terms.update([job_title])
            jd_terms.update([token for token in job_title.split() if len(token) > 2])

        resume_skills = []
        resume_skills.extend(safe_list(resume_data.get("technical_skills", [])))
        resume_skills.extend(safe_list(resume_data.get("tools", [])))
        resume_skills.extend(safe_list(resume_data.get("soft_skills", [])))
        resume_skill_terms = set(extract_terms(resume_skills))

        summary_text = normalize_phrase(resume_data.get("summary", ""))
        projects_text = " ".join(
            normalize_phrase(p.get("description", "") if isinstance(p, dict) else p)
            for p in safe_list(resume_data.get("projects", []))
        )
        internships_text = " ".join(
            normalize_phrase(i.get("description", "") if isinstance(i, dict) else i)
            for i in safe_list(resume_data.get("internships", []))
        )
        achievements_text = " ".join(extract_terms(resume_data.get("achievements", [])))
        resume_text = f"{summary_text} {projects_text} {internships_text} {achievements_text}".strip()

        matched_keywords = sorted(
            [term for term in jd_terms if term and (term in resume_text or term in resume_skill_terms)]
        )
        missing_keywords = sorted([term for term in jd_terms if term and term not in matched_keywords])

        # 1) Keyword match: How much job language appears in resume content
        if jd_terms:
            keyword_match = round((len(matched_keywords) / len(jd_terms)) * 100)
        else:
            keyword_match = 60 if resume_text else 20

        # 2) Skills match: Required + preferred skills overlap
        all_job_skills = set(required_skills + preferred_skills)
        if all_job_skills:
            matched_job_skills = [s for s in all_job_skills if s in resume_skill_terms or s in resume_text]
            skills_match = round((len(matched_job_skills) / len(all_job_skills)) * 100)
        else:
            skills_match = min(100, 25 + len(resume_skill_terms) * 8) if resume_skill_terms else 20

        # 3) Experience match: Internships/projects/experience evidence
        internships = safe_list(resume_data.get("internships", []))
        projects = safe_list(resume_data.get("projects", []))
        experiences = safe_list(resume_data.get("experience", []))
        experience_units = len(internships) + len(projects) + len(experiences)
        experience_match = min(100, 20 + experience_units * 20) if experience_units else 20

        # 4) Education match: Degree/course + institution + CGPA/year completeness
        degree_fields_present = any([
            resume_data.get("degree"),
            resume_data.get("course"),
            resume_data.get("branch"),
        ])
        university_present = bool(resume_data.get("university"))
        cgpa_present = bool(resume_data.get("cgpa"))
        graduation_present = bool(resume_data.get("graduation_year"))

        education_match = 0
        education_match += 40 if degree_fields_present else 0
        education_match += 20 if university_present else 0
        education_match += 20 if cgpa_present else 0
        education_match += 20 if graduation_present else 0

        # 5) Format compatibility: ATS-friendly section completeness
        section_checks = [
            bool(resume_data.get("name")),
            bool(resume_data.get("email")),
            bool(resume_data.get("phone")),
            bool(summary_text),
            bool(resume_skill_terms),
            bool(projects),
            degree_fields_present or university_present,
        ]
        format_compatibility = round((sum(section_checks) / len(section_checks)) * 100)

        # Weighted total score
        total_score = round(
            (keyword_match * 0.30)
            + (skills_match * 0.30)
            + (experience_match * 0.15)
            + (education_match * 0.10)
            + (format_compatibility * 0.15)
        )
        total_score = max(0, min(100, total_score))

        recommendations = []
        if keyword_match < 60:
            recommendations.append("Add more job-description keywords in summary and project descriptions")
        if skills_match < 60:
            recommendations.append("Add missing required skills through projects, certifications, or internships")
        if experience_match < 60:
            recommendations.append("Include project impact and internship achievements with measurable outcomes")
        if education_match < 70:
            recommendations.append("Complete education details including degree, university, graduation year, and CGPA")
        if format_compatibility < 80:
            recommendations.append("Complete essential ATS sections: contact info, summary, skills, projects, education")
        if not recommendations:
            recommendations.append("Strong ATS profile. Keep tailoring keywords for each job posting")

        return {
            "total_score": total_score,
            "breakdown": {
                "keyword_match": keyword_match,
                "skills_match": skills_match,
                "experience_match": experience_match,
                "education_match": education_match,
                "format_compatibility": format_compatibility,
            },
            "matched_keywords": matched_keywords[:20],
            "missing_keywords": missing_keywords[:20],
            "recommendations": recommendations,
        }
    
    @staticmethod
    def build_complete_resume(student_data: dict, job_title: str = None, jd_content: str = None) -> dict:
        """
        Main function to build complete personalized resume
        """
        # Check if AI service is available
        if not GENAI_AVAILABLE:
            return {
                "success": False,
                "message": "AI Resume Builder service is not configured. Please configure GEMINI_API_KEY to enable AI features.",
                "resume": {
                    "formatted_resume": "",
                    "suggestions": [],
                    "optimization_tips": [],
                    "match_analysis": {}
                }
            }
        
        print("🚀 Starting AI Resume Builder...")
        
        # Step 1: Parse JD if provided
        job_data = {}
        if jd_content:
            print("📄 Parsing Job Description...")
            job_data = AIResumeBuilder.parse_jd_file(jd_content, "text")
        elif job_title:
            job_data = {"job_title": job_title, "required_skills": []}
        
        # Step 2: Extract keywords from JD
        keywords = []
        if jd_content:
            keywords = AIResumeBuilder.extract_keywords_from_jd(jd_content)
        
        # Step 3: Analyze student against job
        print("🔍 Analyzing student profile...")
        analysis = AIResumeBuilder.analyze_student_profile(student_data, job_data)
        
        # Step 4: Generate optimized summary
        print("📝 Generating professional summary...")
        optimized_summary = AIResumeBuilder.generate_ats_optimized_summary(
            student_data, job_data, analysis
        )

        # Step 4.5: Generate career objective
        print("🎯 Generating career objective...")
        career_objective = AIResumeBuilder.generate_career_objective(
            student_data,
            job_data,
            analysis,
            keywords,
        )

        # Step 4.6: Generate objective options for user selection
        print("🧩 Generating objective suggestions...")
        objective_suggestions = AIResumeBuilder.generate_objective_suggestions(
            student_data,
            job_data,
            analysis,
            keywords,
            base_objective=career_objective,
        )
        
        # Step 5: Prioritize skills
        print("🎯 Prioritizing skills...")
        prioritized_skills = AIResumeBuilder.prioritize_skills_by_job(
            student_data.get('technical_skills', []),
            job_data.get('required_skills', [])
        )
        
        # Step 6: Enhance projects
        print("🚀 Enhancing project descriptions...")
        enhanced_projects = AIResumeBuilder.enhance_project_descriptions(
            student_data.get('projects', []),
            job_data,
            analysis.get('matched_skills', [])
        )
        
        # Step 7: Enhance achievements
        print("🏆 Enhancing achievements...")
        enhanced_achievements = AIResumeBuilder.generate_achievement_bullets(
            student_data.get('achievements', []),
            job_data
        )
        
        # Step 8: Calculate ATS score
        print("📊 Calculating ATS score...")
        ats_result = AIResumeBuilder.calculate_ats_score(
            student_data, job_data, keywords
        )
        
        # Step 9: Build final resume
        final_resume = {
            "personal_info": {
                "name": student_data.get('name', ''),
                "email": student_data.get('email', ''),
                "phone": student_data.get('phone', ''),
                "location": student_data.get('location', ''),
                "linkedin": student_data.get('linkedin', ''),
                "github": student_data.get('github', ''),
                "portfolio": student_data.get('portfolio', '')
            },
            "target_job": {
                "title": job_data.get('job_title', job_title),
                "industry": job_data.get('industry', ''),
                "match_percentage": analysis.get('match_percentage', 0)
            },
            "career_objective": career_objective,
            "objective_suggestions": objective_suggestions,
            "professional_summary": optimized_summary,
            "skills": {
                "technical_skills": prioritized_skills,
                "tools": student_data.get('tools', []),
                "languages": student_data.get('languages', []),
                "soft_skills": student_data.get('soft_skills', [])
            },
            "projects": enhanced_projects,
            "experience": student_data.get('experience', []),
            "internships": student_data.get('internships', []),
            "education": {
                "degree": student_data.get('degree', ''),
                "university": student_data.get('university', ''),
                "graduation_year": student_data.get('graduation_year', ''),
                "cgpa": student_data.get('cgpa', ''),
                "course": student_data.get('course', ''),
                "branch": student_data.get('branch', '')
            },
            "certifications": student_data.get('certifications', []),
            "achievements": enhanced_achievements,
            "ats_analysis": {
                "score": ats_result.get('total_score', 0),
                "breakdown": ats_result.get('breakdown', {}),
                "matched_keywords": ats_result.get('matched_keywords', []),
                "missing_keywords": ats_result.get('missing_keywords', []),
                "recommendations": ats_result.get('recommendations', [])
            },
            "skill_gap_analysis": {
                "matched_skills": analysis.get('matched_skills', []),
                "missing_skills": analysis.get('missing_skills', []),
                "improvement_suggestions": analysis.get('improvement_suggestions', [])
            }
        }
        
        print("✅ Resume building complete!")
        return final_resume

# Convenience function for the router
def build_personalized_resume(student_data: dict, job_title: str = None, jd_content: str = None):
    """
    Wrapper function for the router
    """
    return AIResumeBuilder.build_complete_resume(student_data, job_title, jd_content)