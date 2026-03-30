#!/usr/bin/env python3
"""Remove duplicate question rows while preserving quiz coverage."""

from __future__ import annotations

import argparse
import sys
from collections import defaultdict
from pathlib import Path
from typing import Dict, Iterable, List, Tuple


BACKEND_ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(BACKEND_ROOT))

from app.database.session import SessionLocal
from app.models.question import Question
from app.models.quiz import Quiz


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Deduplicate questions and redundant quizzes")
    parser.add_argument(
        "--execute",
        action="store_true",
        help="Apply the cleanup. Without this flag the script runs in dry-run mode.",
    )
    return parser.parse_args()


def normalize_text(value: object) -> str:
    return " ".join(str(value or "").split()).strip().lower()


def normalize_options(value: object) -> Tuple[str, ...]:
    if isinstance(value, list):
        return tuple(normalize_text(item) for item in value)
    if isinstance(value, dict):
        return tuple(normalize_text(value.get(key, "")) for key in ("A", "B", "C", "D"))
    return ()


def question_content_key(question: Question) -> Tuple[str, Tuple[str, ...], str]:
    return (
        normalize_text(question.question),
        normalize_options(question.options),
        normalize_text(question.correct_answer),
    )


def quiz_scope_key(quiz: Quiz) -> Tuple[str, str, str, str, str, str, str]:
    return (
        quiz.company,
        quiz.track,
        quiz.exam_type,
        quiz.category,
        quiz.topic,
        quiz.difficulty,
        quiz.question_type,
    )


def bank_scope_key(question: Question) -> Tuple[str, str, str, str, str, str, str, Tuple[str, ...], str]:
    return (
        question.company,
        question.track,
        question.exam_type,
        question.category,
        question.topic,
        question.difficulty,
        normalize_text(question.question),
        normalize_options(question.options),
        normalize_text(question.correct_answer),
    )


def question_scope_key(question: Question) -> Tuple[str, str, str, str, str, str, str, Tuple[str, ...], str]:
    return bank_scope_key(question)


def collect_quiz_actions(quizzes: Iterable[Quiz], questions: Iterable[Question]) -> Dict[str, object]:
    questions_by_quiz: Dict[int, List[Question]] = defaultdict(list)
    for question in questions:
        if question.quiz_id is not None:
            questions_by_quiz[question.quiz_id].append(question)

    quiz_groups: Dict[Tuple[str, ...], List[Quiz]] = defaultdict(list)
    for quiz in quizzes:
        quiz_groups[quiz_scope_key(quiz)].append(quiz)

    delete_question_ids: set[int] = set()
    reassign_question_ids: Dict[int, int] = {}
    delete_quiz_ids: set[int] = set()
    canonical_counts: Dict[int, int] = {}
    affected_quiz_ids: set[int] = set()

    for grouped_quizzes in quiz_groups.values():
        grouped_quizzes.sort(key=lambda item: item.id)
        canonical_quiz = grouped_quizzes[0]
        seen_keys: Dict[Tuple[str, Tuple[str, ...], str], int] = {}
        kept_count = 0

        ordered_questions: List[Question] = []
        for quiz in grouped_quizzes:
            ordered_questions.extend(sorted(questions_by_quiz.get(quiz.id, []), key=lambda item: item.id))

        for question in ordered_questions:
            key = question_content_key(question)
            if key in seen_keys:
                delete_question_ids.add(question.id)
                continue

            seen_keys[key] = question.id
            kept_count += 1
            if question.quiz_id != canonical_quiz.id:
                reassign_question_ids[question.id] = canonical_quiz.id
                affected_quiz_ids.add(question.quiz_id)
                affected_quiz_ids.add(canonical_quiz.id)

        canonical_counts[canonical_quiz.id] = kept_count

        for quiz in grouped_quizzes[1:]:
            delete_quiz_ids.add(quiz.id)
            affected_quiz_ids.add(quiz.id)

        affected_quiz_ids.add(canonical_quiz.id)

    return {
        "delete_question_ids": delete_question_ids,
        "reassign_question_ids": reassign_question_ids,
        "delete_quiz_ids": delete_quiz_ids,
        "canonical_counts": canonical_counts,
        "affected_quiz_ids": affected_quiz_ids,
    }


def collect_bank_actions(questions: Iterable[Question]) -> Dict[str, object]:
    bank_groups: Dict[Tuple[str, ...], List[Question]] = defaultdict(list)
    scoped_quiz_questions: set[Tuple[str, ...]] = set()

    for question in questions:
        if question.quiz_id is not None:
            scoped_quiz_questions.add(question_scope_key(question))

    for question in questions:
        if question.quiz_id is None:
            bank_groups[bank_scope_key(question)].append(question)

    delete_question_ids: set[int] = set()
    for scope_key, grouped_questions in bank_groups.items():
        grouped_questions.sort(key=lambda item: item.id)

        if scope_key in scoped_quiz_questions:
            for question in grouped_questions:
                delete_question_ids.add(question.id)
            continue

        for question in grouped_questions[1:]:
            delete_question_ids.add(question.id)

    return {"delete_question_ids": delete_question_ids}


def apply_actions() -> Dict[str, int]:
    db = SessionLocal()
    try:
        quizzes = db.query(Quiz).all()
        questions = db.query(Question).all()

        quiz_actions = collect_quiz_actions(quizzes, questions)
        bank_actions = collect_bank_actions(questions)

        deleted_questions = 0
        reassigned_questions = 0
        deleted_quizzes = 0

        delete_question_ids = set(quiz_actions["delete_question_ids"]) | set(bank_actions["delete_question_ids"])
        reassign_question_ids = dict(quiz_actions["reassign_question_ids"])

        for question_id, quiz_id in reassign_question_ids.items():
            if question_id in delete_question_ids:
                continue
            question = db.get(Question, question_id)
            if question and question.quiz_id != quiz_id:
                question.quiz_id = quiz_id
                reassigned_questions += 1

        for question_id in sorted(delete_question_ids):
            question = db.get(Question, question_id)
            if question is not None:
                db.delete(question)
                deleted_questions += 1

        for quiz_id, question_count in quiz_actions["canonical_counts"].items():
            quiz = db.get(Quiz, quiz_id)
            if quiz is not None:
                quiz.question_count = question_count

        for quiz_id in sorted(quiz_actions["delete_quiz_ids"]):
            quiz = db.get(Quiz, quiz_id)
            if quiz is not None:
                db.delete(quiz)
                deleted_quizzes += 1

        db.commit()

        remaining_questions = db.query(Question).count()
        remaining_quizzes = db.query(Quiz).count()

        return {
            "deleted_questions": deleted_questions,
            "reassigned_questions": reassigned_questions,
            "deleted_quizzes": deleted_quizzes,
            "remaining_questions": remaining_questions,
            "remaining_quizzes": remaining_quizzes,
        }
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


def inspect_actions() -> Dict[str, int]:
    db = SessionLocal()
    try:
        quizzes = db.query(Quiz).all()
        questions = db.query(Question).all()

        quiz_actions = collect_quiz_actions(quizzes, questions)
        bank_actions = collect_bank_actions(questions)

        return {
            "duplicate_quiz_questions": len(quiz_actions["delete_question_ids"]),
            "duplicate_bank_questions": len(bank_actions["delete_question_ids"]),
            "questions_to_reassign": len(quiz_actions["reassign_question_ids"]),
            "redundant_quizzes": len(quiz_actions["delete_quiz_ids"]),
            "total_questions": len(questions),
            "total_quizzes": len(quizzes),
        }
    finally:
        db.close()


def main() -> None:
    args = parse_args()

    if not args.execute:
        summary = inspect_actions()
        print("Dry run summary:")
        for key, value in summary.items():
            print(f"{key}={value}")
        return

    result = apply_actions()
    print("Cleanup complete:")
    for key, value in result.items():
        print(f"{key}={value}")


if __name__ == "__main__":
    main()