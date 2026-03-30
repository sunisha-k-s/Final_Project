#!/usr/bin/env python3
"""Convert aptitude CSV into project JSON and import it across company-specific quiz styles."""

from __future__ import annotations

import argparse
import csv
import hashlib
import json
import sys
from collections import defaultdict
from pathlib import Path
from typing import Dict, Iterable, List


BACKEND_ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_ROOT))

from app.database.session import SessionLocal
from app.models.question import Question
from app.models.quiz import Quiz


DEFAULT_SOURCE = "aptitude_csv_multi_company"
DEFAULT_JSON_OUTPUT = BACKEND_ROOT / "sample_questions" / "aptitude_multi_company_generated.json"
QUESTION_BANK_PATH = BACKEND_ROOT / "app" / "config" / "question_bank.json"

QUANTITATIVE_TOPICS = {
    "percentages",
    "profit and loss",
    "simple interest",
    "compound interest",
    "speed and distance",
    "time and work",
    "ratio and proportion",
    "averages",
    "algebra",
    "mensuration",
    "hcf and lcm",
    "mixtures",
    "pipes and cisterns",
    "ages",
    "boats and streams",
    "data interpretation",
    "number systems",
    "logarithms",
    "aptitude",
}

LOGICAL_TOPICS = {
    "number series",
    "permutation and combination",
    "probability",
    "clocks",
    "calendars",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Map aptitude CSV questions to company-specific project quiz structures"
    )
    parser.add_argument("--file", required=True, help="Path to the source aptitude CSV file")
    parser.add_argument(
        "--json-out",
        default=str(DEFAULT_JSON_OUTPUT),
        help="Path to write the generated project-shaped JSON file",
    )
    parser.add_argument(
        "--source",
        default=DEFAULT_SOURCE,
        help="Question source tag used for DB rows and replacement cleanup",
    )
    parser.add_argument(
        "--replace",
        action="store_true",
        help="Delete previously imported questions/quizzes for the same source before import",
    )
    return parser.parse_args()


def normalize_text(value: str | None, default: str = "") -> str:
    return (value or default).strip()


def classify_family(topic: str, section: str) -> str:
    topic_key = normalize_text(topic).lower()
    section_key = normalize_text(section).lower()

    if topic_key in LOGICAL_TOPICS:
        return "logical"

    if topic_key in QUANTITATIVE_TOPICS:
        return "quantitative"

    if "reason" in topic_key or "series" in topic_key or "calendar" in topic_key or "clock" in topic_key:
        return "logical"

    if "numerical" in section_key or "aptitude" in section_key:
        return "quantitative"

    return "mixed"


def determine_target_family(exam_type: str, category: str) -> str | None:
    text = f"{exam_type} {category}".lower()

    if "verbal" in text:
        return None

    if "technical aptitude" in text or "engineering aptitude" in text:
        return "mixed"

    if "quantitative" in text and "logical" in text:
        return "mixed"

    if "logical" in text or "analytical" in text or "reasoning" in text:
        return "logical"

    if "quantitative" in text or "aptitude" in text:
        return "quantitative"

    return None


def stable_offset(key: str, size: int) -> int:
    if size <= 0:
        return 0
    digest = hashlib.sha256(key.encode("utf-8")).hexdigest()
    return int(digest[:12], 16) % size


def load_question_bank_targets(config_path: Path) -> List[Dict[str, str | int]]:
    payload = json.loads(config_path.read_text(encoding="utf-8"))
    targets: List[Dict[str, str | int]] = []

    for company in payload.get("companies", []):
        company_name = normalize_text(company.get("company_name"))
        track = normalize_text(company.get("track"), "Software Engineer")

        for exam_type, categories in company.get("exam_types", {}).items():
            for category_info in categories:
                category = normalize_text(category_info.get("category"))
                total_questions = int(category_info.get("total_questions") or 0)
                family = determine_target_family(exam_type, category)
                if not family or total_questions <= 0:
                    continue

                targets.append(
                    {
                        "company": company_name,
                        "track": track,
                        "exam_type": exam_type,
                        "category": category,
                        "total_questions": total_questions,
                        "family": family,
                    }
                )

    return targets


def load_csv_questions(csv_path: Path) -> List[Dict[str, str]]:
    rows: List[Dict[str, str]] = []

    with csv_path.open("r", encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            options = {
                "A": normalize_text(row.get("A")),
                "B": normalize_text(row.get("B")),
                "C": normalize_text(row.get("C")),
                "D": normalize_text(row.get("D")),
            }
            answer_key = normalize_text(row.get("answer")).upper()
            answer_text = options.get(answer_key, answer_key)
            topic = normalize_text(row.get("topic"), "General Aptitude")
            section = normalize_text(row.get("section"), "Aptitude")

            rows.append(
                {
                    "csv_id": normalize_text(row.get("id")),
                    "section": section,
                    "difficulty": normalize_text(row.get("difficulty"), "Medium").capitalize(),
                    "topic": topic,
                    "question": normalize_text(row.get("question")),
                    "options": options,
                    "correct_answer": answer_text,
                    "family": classify_family(topic, section),
                }
            )

    return rows


def build_family_buckets(rows: Iterable[Dict[str, str]]) -> Dict[str, List[Dict[str, str]]]:
    buckets: Dict[str, List[Dict[str, str]]] = defaultdict(list)

    for row in rows:
        buckets[row["family"]].append(row)

    buckets["mixed"] = list(rows)
    return buckets


def select_rows_for_target(
    rows: List[Dict[str, str]],
    target: Dict[str, str | int],
) -> List[Dict[str, str]]:
    if not rows:
        return []

    count = int(target["total_questions"])
    key = f"{target['company']}|{target['exam_type']}|{target['category']}"
    start = stable_offset(key, len(rows))

    selected: List[Dict[str, str]] = []
    for index in range(count):
        selected.append(rows[(start + index) % len(rows)])
    return selected


def build_json_payload(
    csv_rows: List[Dict[str, str]],
    targets: List[Dict[str, str | int]],
    source: str,
    csv_file: Path,
) -> Dict[str, object]:
    buckets = build_family_buckets(csv_rows)
    questions: List[Dict[str, object]] = []
    summary: Dict[str, Dict[str, int]] = defaultdict(lambda: {"questions": 0, "categories": 0})

    for target in targets:
        family = str(target["family"])
        selected_rows = select_rows_for_target(buckets.get(family, []), target)
        if not selected_rows:
            continue

        summary[str(target["company"])]["categories"] += 1

        for row in selected_rows:
            questions.append(
                {
                    "company": target["company"],
                    "track": target["track"],
                    "exam_type": target["exam_type"],
                    "category": target["category"],
                    "topic": row["topic"],
                    "difficulty": row["difficulty"],
                    "question_type": "MCQ",
                    "question": row["question"],
                    "options": row["options"],
                    "correct_answer": row["correct_answer"],
                    "explanation": f"Imported from {csv_file.name} ({row['csv_id']}, {row['section']})",
                    "source": source,
                    "approved": True,
                }
            )
            summary[str(target["company"])]["questions"] += 1

    return {
        "metadata": {
            "source": source,
            "generated_from_csv": str(csv_file),
            "total_questions": len(questions),
            "covered_companies": len(summary),
            "company_summary": summary,
        },
        "questions": questions,
    }


def write_json_output(payload: Dict[str, object], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def clear_previous_import(db, source: str) -> tuple[int, int]:
    previous_questions = db.query(Question).filter(Question.source == source).all()
    if not previous_questions:
        return 0, 0

    quiz_ids = {question.quiz_id for question in previous_questions if question.quiz_id is not None}
    deleted_questions = len(previous_questions)

    db.query(Question).filter(Question.source == source).delete(synchronize_session=False)

    deleted_quizzes = 0
    if quiz_ids:
        deleted_quizzes = db.query(Quiz).filter(Quiz.id.in_(quiz_ids)).delete(synchronize_session=False)

    return deleted_questions, deleted_quizzes


def import_payload_to_db(payload: Dict[str, object], source: str, replace: bool) -> Dict[str, int]:
    question_items = payload.get("questions", [])
    grouped: Dict[tuple, List[Dict[str, object]]] = defaultdict(list)

    for item in question_items:
        grouped[
            (
                item["company"],
                item["track"],
                item["exam_type"],
                item["category"],
                item["topic"],
                item["difficulty"],
            )
        ].append(item)

    db = SessionLocal()

    try:
        deleted_questions = 0
        deleted_quizzes = 0
        if replace:
            deleted_questions, deleted_quizzes = clear_previous_import(db, source)
            db.commit()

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

            for question in questions:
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
                        question=question["question"],
                        options=[question["options"][key] for key in ("A", "B", "C", "D")],
                        correct_answer=question["correct_answer"],
                        explanation=question["explanation"],
                        source=source,
                        approved=True,
                    )
                )
                created_questions += 1

        db.commit()
        return {
            "deleted_questions": deleted_questions,
            "deleted_quizzes": deleted_quizzes,
            "created_quizzes": created_quizzes,
            "created_questions": created_questions,
        }
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def main() -> None:
    args = parse_args()
    csv_path = Path(args.file)
    json_output = Path(args.json_out)

    if not csv_path.exists():
        raise FileNotFoundError(f"CSV file not found: {csv_path}")

    csv_rows = load_csv_questions(csv_path)
    targets = load_question_bank_targets(QUESTION_BANK_PATH)
    payload = build_json_payload(csv_rows, targets, args.source, csv_path)
    write_json_output(payload, json_output)
    result = import_payload_to_db(payload, args.source, args.replace)

    print(f"Generated JSON: {json_output}")
    print(f"Source tag: {args.source}")
    print(f"Covered companies: {payload['metadata']['covered_companies']}")
    print(f"Generated questions: {payload['metadata']['total_questions']}")
    print(
        "Import summary: "
        f"deleted_questions={result['deleted_questions']}, "
        f"deleted_quizzes={result['deleted_quizzes']}, "
        f"created_quizzes={result['created_quizzes']}, "
        f"created_questions={result['created_questions']}"
    )


if __name__ == "__main__":
    main()