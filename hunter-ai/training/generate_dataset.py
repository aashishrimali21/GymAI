"""
Generates a synthetic labeled dataset for training and evaluating the
Decision Tree and Random Forest recommenders against the Rule-Based
baseline.

Real labeled gym-member data isn't available for this academic project,
so labels are produced by the rule-based engine with injected label
noise (to simulate real-world inconsistency -- e.g. two trainers
giving slightly different advice for similar members). This lets the
ML models be evaluated on how well they learn/generalize the underlying
pattern rather than trivially memorizing the rules.

Run: python training/generate_dataset.py
Output: training/dataset.csv
"""

import random
import sys
import os

import numpy as np
import pandas as pd

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))
from recommenders.rule_based import (
    recommend_workout_split,
    recommend_diet_type,
    ACTIVITY_LEVELS,
    FITNESS_GOALS,
)

RANDOM_SEED = 42
N_SAMPLES = 3000
LABEL_NOISE_RATE = 0.08  # 8% of labels randomly flipped to simulate real-world variance

random.seed(RANDOM_SEED)
np.random.seed(RANDOM_SEED)


def generate_row():
    age = random.randint(18, 60)
    gender = random.choice(["MALE", "FEMALE"])
    height_cm = round(random.uniform(150, 200), 1)
    weight_kg = round(random.uniform(45, 120), 1)
    activity_level = random.choice(ACTIVITY_LEVELS)
    fitness_goal = random.choice(FITNESS_GOALS)

    bmi = round(weight_kg / ((height_cm / 100) ** 2), 2)

    workout_label = recommend_workout_split(fitness_goal, activity_level, bmi)
    diet_label = recommend_diet_type(fitness_goal, activity_level, bmi)

    return {
        "age": age,
        "gender": gender,
        "height_cm": height_cm,
        "weight_kg": weight_kg,
        "bmi": bmi,
        "activity_level": activity_level,
        "fitness_goal": fitness_goal,
        "workout_label": workout_label,
        "diet_label": diet_label,
    }


def inject_label_noise(df: pd.DataFrame, column: str, rate: float) -> pd.DataFrame:
    labels = df[column].unique().tolist()
    n_noisy = int(len(df) * rate)
    noisy_indices = np.random.choice(df.index, size=n_noisy, replace=False)

    for idx in noisy_indices:
        current = df.at[idx, column]
        alternatives = [l for l in labels if l != current]
        df.at[idx, column] = random.choice(alternatives)

    return df


def main():
    rows = [generate_row() for _ in range(N_SAMPLES)]
    df = pd.DataFrame(rows)

    df = inject_label_noise(df, "workout_label", LABEL_NOISE_RATE)
    df = inject_label_noise(df, "diet_label", LABEL_NOISE_RATE)

    output_path = os.path.join(os.path.dirname(__file__), "dataset.csv")
    df.to_csv(output_path, index=False)
    print(f"Generated {len(df)} rows -> {output_path}")
    print("\nWorkout label distribution:")
    print(df["workout_label"].value_counts())
    print("\nDiet label distribution:")
    print(df["diet_label"].value_counts())


if __name__ == "__main__":
    main()
