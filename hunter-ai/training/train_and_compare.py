"""
Trains Decision Tree and Random Forest models for both workout and diet
recommendation, evaluates them against each other AND the Rule-Based
baseline, and produces the comparison table + charts for the research
report / IEEE paper.

Metrics: Accuracy, Precision (macro), Recall (macro), F1 (macro),
and average execution time per prediction (ms).

Run: python training/train_and_compare.py
Requires: training/dataset.csv (run generate_dataset.py first)

Outputs:
  - models/decision_tree_workout.pkl, models/random_forest_workout.pkl
  - models/decision_tree_diet.pkl,    models/random_forest_diet.pkl
  - models/label_encoders.pkl (encodes categorical inputs consistently)
  - training/comparison_results.csv
  - training/comparison_chart.png
"""

import os
import sys
import time

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder
from sklearn.tree import DecisionTreeClassifier

sys.path.append(os.path.join(os.path.dirname(__file__), ".."))
from recommenders.rule_based import recommend_workout_split, recommend_diet_type

BASE_DIR = os.path.dirname(__file__)
DATASET_PATH = os.path.join(BASE_DIR, "dataset.csv")
MODELS_DIR = os.path.join(BASE_DIR, "..", "models")
os.makedirs(MODELS_DIR, exist_ok=True)

FEATURE_COLUMNS = ["age", "gender", "height_cm", "weight_kg", "bmi", "activity_level", "fitness_goal"]
CATEGORICAL_COLUMNS = ["gender", "activity_level", "fitness_goal"]


def encode_features(df: pd.DataFrame, encoders: dict = None, fit: bool = False):
    df = df.copy()
    if encoders is None:
        encoders = {}

    for col in CATEGORICAL_COLUMNS:
        if fit:
            enc = LabelEncoder()
            df[col] = enc.fit_transform(df[col])
            encoders[col] = enc
        else:
            enc = encoders[col]
            df[col] = enc.transform(df[col])

    return df, encoders


def evaluate_model(model, X_test, y_test) -> dict:
    start = time.perf_counter()
    predictions = model.predict(X_test)
    elapsed_ms = ((time.perf_counter() - start) / len(X_test)) * 1000

    return {
        "accuracy": accuracy_score(y_test, predictions),
        "precision": precision_score(y_test, predictions, average="macro", zero_division=0),
        "recall": recall_score(y_test, predictions, average="macro", zero_division=0),
        "f1_score": f1_score(y_test, predictions, average="macro", zero_division=0),
        "execution_time_ms": elapsed_ms,
    }


def evaluate_rule_based(df_test_raw: pd.DataFrame, label_column: str, recommend_fn) -> dict:
    start = time.perf_counter()
    predictions = df_test_raw.apply(
        lambda row: recommend_fn(row["fitness_goal"], row["activity_level"], row["bmi"]),
        axis=1,
    )
    elapsed_ms = ((time.perf_counter() - start) / len(df_test_raw)) * 1000

    y_test = df_test_raw[label_column]
    return {
        "accuracy": accuracy_score(y_test, predictions),
        "precision": precision_score(y_test, predictions, average="macro", zero_division=0),
        "recall": recall_score(y_test, predictions, average="macro", zero_division=0),
        "f1_score": f1_score(y_test, predictions, average="macro", zero_division=0),
        "execution_time_ms": elapsed_ms,
    }


def train_and_evaluate_target(df: pd.DataFrame, label_column: str, target_name: str, rule_fn) -> list:
    df_train_raw, df_test_raw = train_test_split(df, test_size=0.2, random_state=42, stratify=df[label_column])

    X_all, encoders = encode_features(df[FEATURE_COLUMNS], fit=True)
    X_train = X_all.loc[df_train_raw.index]
    X_test = X_all.loc[df_test_raw.index]
    y_train = df_train_raw[label_column]
    y_test = df_test_raw[label_column]

    results = []

    # --- Rule-Based baseline ---
    rb_metrics = evaluate_rule_based(df_test_raw, label_column, rule_fn)
    results.append({"target": target_name, "algorithm": "Rule-Based", **rb_metrics})

    # --- Decision Tree ---
    dt_model = DecisionTreeClassifier(max_depth=8, random_state=42)
    dt_model.fit(X_train, y_train)
    dt_metrics = evaluate_model(dt_model, X_test, y_test)
    results.append({"target": target_name, "algorithm": "Decision Tree", **dt_metrics})
    joblib.dump(dt_model, os.path.join(MODELS_DIR, f"decision_tree_{target_name}.pkl"))

    # --- Random Forest ---
    rf_model = RandomForestClassifier(n_estimators=150, max_depth=10, random_state=42)
    rf_model.fit(X_train, y_train)
    rf_metrics = evaluate_model(rf_model, X_test, y_test)
    results.append({"target": target_name, "algorithm": "Random Forest", **rf_metrics})
    joblib.dump(rf_model, os.path.join(MODELS_DIR, f"random_forest_{target_name}.pkl"))

    joblib.dump(encoders, os.path.join(MODELS_DIR, f"label_encoders_{target_name}.pkl"))

    return results


def plot_comparison(results_df: pd.DataFrame, output_path: str):
    metrics = ["accuracy", "precision", "recall", "f1_score"]
    targets = results_df["target"].unique()

    fig, axes = plt.subplots(1, len(targets), figsize=(7 * len(targets), 5))
    if len(targets) == 1:
        axes = [axes]

    for ax, target in zip(axes, targets):
        subset = results_df[results_df["target"] == target]
        x = range(len(metrics))
        width = 0.25

        for i, algo in enumerate(subset["algorithm"]):
            row = subset[subset["algorithm"] == algo].iloc[0]
            values = [row[m] for m in metrics]
            ax.bar([xi + i * width for xi in x], values, width=width, label=algo)

        ax.set_xticks([xi + width for xi in x])
        ax.set_xticklabels(metrics)
        ax.set_ylim(0, 1)
        ax.set_title(f"{target.capitalize()} Recommendation")
        ax.legend()

    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    print(f"Chart saved -> {output_path}")


def main():
    if not os.path.exists(DATASET_PATH):
        raise FileNotFoundError(
            f"{DATASET_PATH} not found. Run 'python training/generate_dataset.py' first."
        )

    df = pd.read_csv(DATASET_PATH)

    all_results = []
    all_results += train_and_evaluate_target(df, "workout_label", "workout", recommend_workout_split)
    all_results += train_and_evaluate_target(df, "diet_label", "diet", recommend_diet_type)

    results_df = pd.DataFrame(all_results)
    results_df = results_df[["target", "algorithm", "accuracy", "precision", "recall", "f1_score", "execution_time_ms"]]

    csv_path = os.path.join(BASE_DIR, "comparison_results.csv")
    results_df.to_csv(csv_path, index=False)

    print("\n=== Research Comparison Results ===\n")
    print(results_df.to_string(index=False))
    print(f"\nSaved -> {csv_path}")

    plot_comparison(results_df, os.path.join(BASE_DIR, "comparison_chart.png"))


if __name__ == "__main__":
    main()
