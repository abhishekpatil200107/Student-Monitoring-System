"""
Classroom Evaluation Strategies and Factory Pattern Implementation
Defines interchangeable scoring algorithms for continuous evaluation criteria.
"""

from abc import ABC, abstractmethod
from typing import Dict, Any, Type


class IEvaluationStrategy(ABC):
    """
    Strategy interface declaring the evaluation algorithm contract
    for diverse live classroom and lab activities.
    """

    @abstractmethod
    def evaluate(self, student_id: int, task_payload: Dict[str, Any]) -> int:
        """Calculate and return criterion evaluation score (0-100)."""
        pass

    @abstractmethod
    def get_criterion_name(self) -> str:
        """Return the unique name of this evaluation criterion."""
        pass


class QuizEvaluationStrategy(IEvaluationStrategy):
    """
    Concrete Strategy evaluating interactive MCQ challenges and live polls.
    Auto-grades student responses against rubric answer keys.
    """

    def evaluate(self, student_id: int, task_payload: Dict[str, Any]) -> int:
        rubric_answers = task_payload.get("rubric_answers", {})
        student_answers = task_payload.get("submission", {})
        if not rubric_answers or not student_answers:
            return 0

        total_questions = len(rubric_answers)
        correct_count = 0
        for q_id, correct_val in rubric_answers.items():
            if str(student_answers.get(str(q_id))) == str(correct_val):
                correct_count += 1

        score = int((correct_count / total_questions) * 100) if total_questions > 0 else 0
        return min(max(score, 0), 100)

    def get_criterion_name(self) -> str:
        return "Interactive Quiz"


class CodeLabEvaluationStrategy(IEvaluationStrategy):
    """
    Concrete Strategy evaluating coding challenges and programming labs.
    Checks test case pass rates and syntax correctness.
    """

    def evaluate(self, student_id: int, task_payload: Dict[str, Any]) -> int:
        test_cases_total = task_payload.get("total_test_cases", 0)
        test_cases_passed = task_payload.get("passed_test_cases", 0)
        if test_cases_total <= 0:
            return task_payload.get("manual_score", 0)

        pass_rate = test_cases_passed / test_cases_total
        return int(pass_rate * 100)

    def get_criterion_name(self) -> str:
        return "Coding Challenge"


class ParticipationEvaluationStrategy(IEvaluationStrategy):
    """
    Concrete Strategy evaluating real-time student engagement, hand raises,
    and discussion contributions.
    """

    def evaluate(self, student_id: int, task_payload: Dict[str, Any]) -> int:
        hand_raises = task_payload.get("hand_raises", 0)
        active_minutes = task_payload.get("active_minutes", 0)
        answers_given = task_payload.get("answers_given", 0)

        raw_score = (hand_raises * 15) + (answers_given * 25) + min(active_minutes * 2, 40)
        return min(raw_score, 100)

    def get_criterion_name(self) -> str:
        return "Classroom Engagement"


class EvaluationCriteriaFactory:
    """
    Creational Factory centralizing the instantiation and discovery
    of evaluation strategies based on criterion keys.
    """

    _registry: Dict[str, Type[IEvaluationStrategy]] = {
        "quiz": QuizEvaluationStrategy,
        "challenge": CodeLabEvaluationStrategy,
        "codelab": CodeLabEvaluationStrategy,
        "participation": ParticipationEvaluationStrategy,
        "engagement": ParticipationEvaluationStrategy,
    }

    @classmethod
    def register_strategy(cls, criterion_key: str, strategy_class: Type[IEvaluationStrategy]):
        cls._registry[criterion_key.lower()] = strategy_class

    @classmethod
    def create(cls, criteria_type: str) -> IEvaluationStrategy:
        strategy_class = cls._registry.get(criteria_type.lower())
        if not strategy_class:
            raise ValueError(f"Unknown evaluation criteria type: '{criteria_type}'")
        return strategy_class()
