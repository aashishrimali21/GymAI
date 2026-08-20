"""
Loads trained Decision Tree / Random Forest models and their label
encoders from disk. If a model hasn't been trained yet (i.e. before
running training/train_and_compare.py), a clear error is raised instead
of a confusing pickle failure.
"""

import os
import joblib

MODELS_DIR = os.path.join(os.path.dirname(__file__), "..", "models")

_cache = {}


def _load(path: str):
    if path in _cache:
        return _cache[path]
    if not os.path.exists(path):
        raise FileNotFoundError(
            f"Model file not found: {path}. "
            "Run 'python training/generate_dataset.py' then "
            "'python training/train_and_compare.py' to train and save models first."
        )
    obj = joblib.load(path)
    _cache[path] = obj
    return obj


def load_model(target: str, algorithm: str):
    """
    target: 'workout' or 'diet'
    algorithm: 'decision_tree' or 'random_forest'
    """
    filename = f"{algorithm}_{target}.pkl"
    return _load(os.path.join(MODELS_DIR, filename))


def load_encoders(target: str):
    filename = f"label_encoders_{target}.pkl"
    return _load(os.path.join(MODELS_DIR, filename))
