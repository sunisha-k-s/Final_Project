#!/usr/bin/env python3
"""Import realistic assessment JSON into quizzes and questions tables."""

import argparse
import json
import sys
from collections import defaultdict
from pathlib import Path

# Add backend directory to path for local imports
sys.path.insert(0, str(Path(__file__).parent))

from app.database.session import SessionLocal
from app.models.question import Question
from app.models.quiz import Quiz

IMPORT_SOURCE = "realistic_assessment_1000"


def normalize_options(raw_options):
    """Convert options object/list into an ordered list of option strings."""
    if isinstance(raw_options, list):
        return [str(opt).strip() for opt in raw_options]

    if isinstance(raw_options, dict):
        # Keep A/B/C/D ordering when option keys are letters
        ordered_keys = sorted(raw_options.keys(), key=lambda k: str(k).upper())
        return [str(raw_options[k]).strip() for k in ordered_keys]

    return []


def normalize_correct_answer(raw_answer, option_map, options):
    """Map letter answers (A/B/C/D) to option text and preserve text answers."""
    if raw_answer is None:
        return ""

    answer_text = str(raw_answer).strip()
    answer_key = answer_text.upper()

    if answer_key in option_map:
        return option_map[answer_key]

    if answer_text in options:
        return answer_text

    return answer_text


def infer_exam_type(category):
    category_lower = (category or "").lower()
    if "aptitude" in category_lower or "quant" in category_lower or "reason" in category_lower:
        return "Aptitude"
    if "verbal" in category_lower or "english" in category_lower:
        return "Verbal"
    return "Technical"


def parse_args():
    parser = argparse.ArgumentParser(description="Import realistic assessment JSON into DB")
    parser.add_argument(
        "--file",
        required=True,
        help="Path to realistic_assessment_1000_questions.json",
    )
    parser.add_argument(
        "--replace",
        action="store_true",
        help="Delete previously imported realistic-assessment quizzes/questions before import",
    )
    return parser.parse_args()


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def clear_previous_import(db):
    """Remove questions/quizzes created by earlier imports from this source."""
    previous_questions = db.query(Question).filter(Question.source == IMPORT_SOURCE).all()
    if not previous_questions:
        return 0, 0

    quiz_ids = {q.quiz_id for q in previous_questions if q.quiz_id is not None}
    deleted_questions = len(previous_questions)

    db.query(Question).filter(Question.source == IMPORT_SOURCE).delete(synchronize_session=False)

    deleted_quizzes = 0
    if quiz_ids:
        deleted_quizzes = db.query(Quiz).filter(Quiz.id.in_(quiz_ids)).delete(synchronize_session=False)

    return deleted_questions, deleted_quizzes


def import_data(file_path, replace=False):
    payload = load_json(file_path)
    if isinstance(payload, list):
        question_items = payload
    elif isinstance(payload, dict) and isinstance(payload.get("questions"), list):
        question_items = payload["questions"]
    else:
        raise ValueError("Expected JSON array or object containing a 'questions' array")

    grouped = defaultdict(list)

    for idx, item in enumerate(question_items, start=1):
        company = (item.get("company") or "Unknown Company").strip()
        category = (item.get("category") or "General").strip()
        topic = (item.get("topic") or category).strip()
        difficulty = (item.get("difficulty") or "Medium").strip().capitalize()
        track = (item.get("track") or "Software Engineer").strip()
        exam_type = (item.get("exam_type") or infer_exam_type(category)).strip()

        options_obj = item.get("options") or {}
        options = normalize_options(options_obj)

        if len(options) < 2:
            # Skip malformed questions that do not have valid options
            continue

        option_map = {}
        if isinstance(options_obj, dict):
            for k, v in options_obj.items():
                option_map[str(k).strip().upper()] = str(v).strip()

        correct_answer = normalize_correct_answer(item.get("correct_answer"), option_map, options)
        question_text = (item.get("question") or "").strip()

        if not question_text or not correct_answer:
            continue

        grouped[(company, track, exam_type, category, topic, difficulty)].append(
            {
                "question": question_text,
                "options": options,
                "correct_answer": correct_answer,
                "explanation": (item.get("explanation") or "").strip() or None,
            }
        )

    db = SessionLocal()

    try:
        if replace:
            deleted_questions, deleted_quizzes = clear_previous_import(db)
            db.commit()
            print(f"Deleted previous import data: {deleted_questions} questions, {deleted_quizzes} quizzes")

        created_quizzes = 0
        created_questions = 0

        for (company, track, exam_type, category, topic, difficulty), questions in grouped.items():
            quiz = Quiz(
                company=company,
                track=track,
                exam_type=exam_type,
                category=category,
                topic=topic,
                difficulty=difficulty,
                question_type="MCQ",
                question_count=len(questions),
            )
            db.add(quiz)
            db.flush()
            created_quizzes += 1

            for q in questions:
                db.add(
                    Question(
                        quiz_id=quiz.id,
                        company=company,
                        track=track,
                        exam_type=exam_type,
                        category=category,
                        topic=topic,
                        difficulty=difficulty,
                        question_type="MCQ",
                        question=q["question"],
                        options=q["options"],
                        correct_answer=q["correct_answer"],
                        explanation=q["explanation"],
                        source=IMPORT_SOURCE,
                        approved=True,
                    )
                )
                created_questions += 1

        db.commit()

        print("Import completed successfully")
        print(f"Created quizzes: {created_quizzes}")
        print(f"Created questions: {created_questions}")

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def main():
    args = parse_args()
    import_data(args.file, replace=args.replace)


if __name__ == "__main__":
    main()
