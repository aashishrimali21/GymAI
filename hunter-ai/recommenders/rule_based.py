"""
Rule-Based Recommendation Engine.

This module encodes fitness-domain expert rules as the baseline
recommender in the research comparison (Rule-Based vs Decision Tree vs
Random Forest). It is also used to generate labels for the synthetic
training dataset, since real labeled gym data isn't available for an
academic project of this scope.
"""

from enum import Enum


class WorkoutSplit(str, Enum):
    FULL_BODY = "FULL_BODY"
    UPPER_LOWER = "UPPER_LOWER"
    PUSH_PULL_LEGS = "PUSH_PULL_LEGS"
    CARDIO_FOCUS = "CARDIO_FOCUS"
    STRENGTH_FOCUS = "STRENGTH_FOCUS"


class DietType(str, Enum):
    HIGH_PROTEIN_DEFICIT = "HIGH_PROTEIN_DEFICIT"
    HIGH_PROTEIN_SURPLUS = "HIGH_PROTEIN_SURPLUS"
    BALANCED_MAINTENANCE = "BALANCED_MAINTENANCE"
    LOW_CARB = "LOW_CARB"
    ENDURANCE_CARB_LOAD = "ENDURANCE_CARB_LOAD"


ACTIVITY_LEVELS = ["SEDENTARY", "LIGHT", "MODERATE", "ACTIVE", "VERY_ACTIVE"]
FITNESS_GOALS = ["WEIGHT_LOSS", "WEIGHT_GAIN", "MUSCLE_GAIN", "MAINTENANCE", "ENDURANCE"]


def recommend_workout_split(fitness_goal: str, activity_level: str, bmi: float) -> str:
    """
    Expert-rule mapping from (goal, activity level, BMI) -> workout split.
    """
    if fitness_goal == "ENDURANCE":
        return WorkoutSplit.CARDIO_FOCUS.value

    if fitness_goal == "MUSCLE_GAIN":
        if activity_level in ("ACTIVE", "VERY_ACTIVE"):
            return WorkoutSplit.PUSH_PULL_LEGS.value
        return WorkoutSplit.UPPER_LOWER.value

    if fitness_goal == "WEIGHT_LOSS":
        if bmi >= 30:
            return WorkoutSplit.FULL_BODY.value
        return WorkoutSplit.CARDIO_FOCUS.value

    if fitness_goal == "WEIGHT_GAIN":
        return WorkoutSplit.STRENGTH_FOCUS.value

    # MAINTENANCE
    if activity_level in ("SEDENTARY", "LIGHT"):
        return WorkoutSplit.FULL_BODY.value
    return WorkoutSplit.UPPER_LOWER.value


def recommend_diet_type(fitness_goal: str, activity_level: str, bmi: float) -> str:
    """
    Expert-rule mapping from (goal, activity level, BMI) -> diet type.
    """
    if fitness_goal == "WEIGHT_LOSS":
        return DietType.HIGH_PROTEIN_DEFICIT.value

    if fitness_goal == "MUSCLE_GAIN":
        return DietType.HIGH_PROTEIN_SURPLUS.value

    if fitness_goal == "WEIGHT_GAIN":
        return DietType.HIGH_PROTEIN_SURPLUS.value

    if fitness_goal == "ENDURANCE":
        return DietType.ENDURANCE_CARB_LOAD.value

    # MAINTENANCE
    if bmi >= 27:
        return DietType.LOW_CARB.value
    return DietType.BALANCED_MAINTENANCE.value
