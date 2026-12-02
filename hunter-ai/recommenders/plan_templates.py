"""
Dynamic Workout & Diet Plan Generation Engine.

Maps recommendation labels and member biometric features to rich,
profile-aware, algorithm-differentiated workout and nutrition plans.
Supports RULE_BASED, DECISION_TREE, and RANDOM_FOREST generation
with controlled variation, realistic exercise selection, and dietary preferences.
"""

import random
import math
from typing import List, Dict, Any, Optional

# ==============================================================================
# 1. EXERCISE POOLS & WORKOUT BUILDERS
# ==============================================================================

EXERCISE_POOLS = {
    "CHEST": [
        "Barbell Bench Press", "Incline Dumbbell Press", "Cable Chest Flyes",
        "Dips", "Decline Dumbbell Press", "Push-ups", "Incline Barbell Bench Press",
        "Pec Deck Flyes", "Dumbbell Pullover"
    ],
    "BACK": [
        "Barbell Deadlift", "Bent-over Barbell Row", "Pull-ups", "Lat Pulldown",
        "Seated Cable Row", "Chest-Supported Row", "Single-Arm Dumbbell Row",
        "T-Bar Row", "Face Pulls"
    ],
    "SHOULDERS": [
        "Overhead Barbell Press", "Dumbbell Shoulder Press", "Dumbbell Lateral Raises",
        "Cable Lateral Raises", "Arnold Press", "Reverse Pec Deck Flyes",
        "Front Plate Raises", "Upright Rows"
    ],
    "LEGS_QUADS": [
        "Barbell Back Squat", "Front Squat", "Leg Press", "Bulgarian Split Squats",
        "Walking Lunges", "Leg Extensions", "Goblet Squats", "Hack Squat"
    ],
    "LEGS_POSTERIOR": [
        "Romanian Deadlift", "Lying Leg Curls", "Seated Leg Curls",
        "Glute Bridges", "Barbell Hip Thrusts", "Standing Calf Raises", "Seated Calf Raises"
    ],
    "ARMS": [
        "Barbell Bicep Curl", "Incline Dumbbell Curl", "Hammer Curls", "Preacher Curl",
        "Tricep Rope Pushdown", "Skull Crushers", "Overhead Tricep Extension", "Close-Grip Bench Press"
    ],
    "CORE": [
        "Hanging Leg Raises", "Plank", "Ab Wheel Rollout", "Cable Woodchoppers",
        "Russian Twists", "Decline Sit-ups", "Side Plank"
    ],
    "CARDIO": [
        "Treadmill Incline Walk", "Treadmill Interval Sprints", "Stationary Cycling",
        "Rowing Machine Intervals", "Jump Rope Circuit", "Stairmaster Intervals",
        "HIIT Bodyweight Circuit", "Elliptical Endurance Session", "Swimming Laps"
    ],
    "CALISTHENICS": [
        "Bodyweight Squats", "Standard Push-ups", "Incline Push-ups", "Pull-ups",
        "Glute Bridges", "Walking Lunges", "Mountain Climbers", "Burpees", "Jumping Jacks"
    ]
}


def _pick_distinct(pool: List[str], count: int, exclude: Optional[set] = None) -> List[str]:
    """Picks `count` distinct exercises from `pool`, avoiding excluded items if possible."""
    candidates = [e for e in pool if not exclude or e not in exclude]
    if len(candidates) < count:
        candidates = pool[:]
    return random.sample(candidates, min(count, len(candidates)))


def build_workout_plan(
    split_label: str,
    algorithm: str,
    fitness_goal: str,
    activity_level: str,
    age: int,
    bmi: float,
    gender: str,
    seed: Optional[int] = None
) -> List[Dict[str, Any]]:
    """
    Builds a weekly workout plan with controlled variation tailored to the
    member's profile and the chosen AI algorithm.
    """
    if seed is not None:
        random.seed(seed)

    plan = []
    used_exercises = set()

    # Determine sets/reps schema based on algorithm, age, and goal
    is_strength = fitness_goal in ("MUSCLE_GAIN", "WEIGHT_GAIN")
    is_fat_loss = fitness_goal == "WEIGHT_LOSS"
    is_endurance = fitness_goal == "ENDURANCE"

    # Algorithm characteristics:
    # - RULE_BASED: Classic standardized scheme with deterministic base rotations
    # - DECISION_TREE: Age/BMI-branched volume & intensity adjustments
    # - RANDOM_FOREST: Dynamic accessory variation and periodized rep ranges

    if algorithm == "RULE_BASED":
        comp_sets, comp_reps = (4, 8) if is_strength else ((3, 12) if is_fat_loss else (3, 15))
        iso_sets, iso_reps = (3, 10) if is_strength else ((3, 15) if is_fat_loss else (3, 15))
    elif algorithm == "DECISION_TREE":
        # Branch by age and BMI
        if age > 45 or bmi >= 32:
            comp_sets, comp_reps = (3, 10)
            iso_sets, iso_reps = (3, 12)
        elif is_strength:
            comp_sets, comp_reps = (4, 6)
            iso_sets, iso_reps = (3, 10)
        else:
            comp_sets, comp_reps = (3, 12)
            iso_sets, iso_reps = (3, 15)
    else:  # RANDOM_FOREST
        # Ensemble multi-angle scheme with dynamic rep ranges
        comp_sets = random.choice([4, 5]) if is_strength else random.choice([3, 4])
        comp_reps = random.choice([6, 8, 10]) if is_strength else random.choice([10, 12, 15])
        iso_sets = random.choice([3, 4])
        iso_reps = random.choice([10, 12, 15])

    # Build split days
    if split_label == "PUSH_PULL_LEGS":
        # Day 1: Push (MON)
        push_ex = _pick_distinct(EXERCISE_POOLS["CHEST"], 2, used_exercises)
        push_ex += _pick_distinct(EXERCISE_POOLS["SHOULDERS"], 1, used_exercises)
        for ex in push_ex:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "MON", "exerciseName": ex, "sets": comp_sets, "reps": comp_reps})

        # Day 2: Pull (TUE)
        pull_ex = _pick_distinct(EXERCISE_POOLS["BACK"], 2, used_exercises)
        pull_ex += _pick_distinct(EXERCISE_POOLS["ARMS"], 1, used_exercises)
        for ex in pull_ex:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "TUE", "exerciseName": ex, "sets": comp_sets, "reps": comp_reps})

        # Day 3: Legs (WED)
        leg_ex = _pick_distinct(EXERCISE_POOLS["LEGS_QUADS"], 1, used_exercises)
        leg_ex += _pick_distinct(EXERCISE_POOLS["LEGS_POSTERIOR"], 1, used_exercises)
        for ex in leg_ex:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "WED", "exerciseName": ex, "sets": comp_sets, "reps": comp_reps})

        # Day 4: Push / Shoulders (THU)
        push2_ex = _pick_distinct(EXERCISE_POOLS["SHOULDERS"], 1, used_exercises)
        push2_ex += _pick_distinct(EXERCISE_POOLS["CHEST"], 1, used_exercises)
        for ex in push2_ex:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "THU", "exerciseName": ex, "sets": iso_sets, "reps": iso_reps})

        # Day 5: Pull / Back (FRI)
        pull2_ex = _pick_distinct(EXERCISE_POOLS["BACK"], 2, used_exercises)
        for ex in pull2_ex:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "FRI", "exerciseName": ex, "sets": iso_sets, "reps": iso_reps})

        # Day 6: Legs / Core (SAT)
        leg2_ex = _pick_distinct(EXERCISE_POOLS["LEGS_POSTERIOR"], 1, used_exercises)
        leg2_ex += _pick_distinct(EXERCISE_POOLS["CORE"], 1, used_exercises)
        for ex in leg2_ex:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "SAT", "exerciseName": ex, "sets": iso_sets, "reps": iso_reps})

    elif split_label == "UPPER_LOWER":
        # Day 1: Upper A (MON)
        up_a = _pick_distinct(EXERCISE_POOLS["CHEST"], 1, used_exercises) + _pick_distinct(EXERCISE_POOLS["BACK"], 1, used_exercises)
        for ex in up_a:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "MON", "exerciseName": ex, "sets": comp_sets, "reps": comp_reps})

        # Day 2: Lower A (TUE)
        low_a = _pick_distinct(EXERCISE_POOLS["LEGS_QUADS"], 1, used_exercises) + _pick_distinct(EXERCISE_POOLS["LEGS_POSTERIOR"], 1, used_exercises)
        for ex in low_a:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "TUE", "exerciseName": ex, "sets": comp_sets, "reps": comp_reps})

        # Day 3: Upper B (THU)
        up_b = _pick_distinct(EXERCISE_POOLS["SHOULDERS"], 1, used_exercises) + _pick_distinct(EXERCISE_POOLS["BACK"], 1, used_exercises)
        for ex in up_b:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "THU", "exerciseName": ex, "sets": iso_sets, "reps": iso_reps})

        # Day 4: Lower B & Core (FRI)
        low_b = _pick_distinct(EXERCISE_POOLS["LEGS_QUADS"], 1, used_exercises) + _pick_distinct(EXERCISE_POOLS["CORE"], 1, used_exercises)
        for ex in low_b:
            used_exercises.add(ex)
            plan.append({"dayOfWeek": "FRI", "exerciseName": ex, "sets": iso_sets, "reps": iso_reps})

    elif split_label == "CARDIO_FOCUS":
        cardio_list = _pick_distinct(EXERCISE_POOLS["CARDIO"], 4)
        days = ["MON", "TUE", "THU", "SAT"]
        durations = [30, 25, 20, 35] if algorithm == "RULE_BASED" else [random.randint(25, 40) for _ in range(4)]
        for day, c_ex, dur in zip(days, cardio_list, durations):
            plan.append({"dayOfWeek": day, "exerciseName": c_ex, "durationMinutes": dur})

    elif split_label == "STRENGTH_FOCUS":
        # MON: Squat focus
        s1 = _pick_distinct(["Barbell Back Squat", "Front Squat", "Box Squat"], 1)[0]
        s1_acc = _pick_distinct(EXERCISE_POOLS["LEGS_POSTERIOR"], 1)[0]
        plan.append({"dayOfWeek": "MON", "exerciseName": s1, "sets": 5, "reps": 5})
        plan.append({"dayOfWeek": "MON", "exerciseName": s1_acc, "sets": 3, "reps": 8})

        # WED: Deadlift focus
        s2 = _pick_distinct(["Barbell Deadlift", "Romanian Deadlift", "Deficit Deadlift"], 1)[0]
        s2_acc = _pick_distinct(EXERCISE_POOLS["BACK"], 1)[0]
        plan.append({"dayOfWeek": "WED", "exerciseName": s2, "sets": 5, "reps": 5})
        plan.append({"dayOfWeek": "WED", "exerciseName": s2_acc, "sets": 3, "reps": 8})

        # FRI: Bench focus
        s3 = _pick_distinct(["Barbell Bench Press", "Incline Barbell Bench Press", "Overhead Barbell Press"], 1)[0]
        s3_acc = _pick_distinct(EXERCISE_POOLS["ARMS"], 1)[0]
        plan.append({"dayOfWeek": "FRI", "exerciseName": s3, "sets": 5, "reps": 5})
        plan.append({"dayOfWeek": "FRI", "exerciseName": s3_acc, "sets": 3, "reps": 8})

    else:  # FULL_BODY default
        days = ["MON", "WED", "FRI"]
        for day in days:
            f_legs = _pick_distinct(EXERCISE_POOLS["LEGS_QUADS"], 1, used_exercises)[0]
            f_push = _pick_distinct(EXERCISE_POOLS["CHEST"] + EXERCISE_POOLS["SHOULDERS"], 1, used_exercises)[0]
            f_pull = _pick_distinct(EXERCISE_POOLS["BACK"], 1, used_exercises)[0]
            used_exercises.update([f_legs, f_push, f_pull])
            plan.append({"dayOfWeek": day, "exerciseName": f_legs, "sets": comp_sets, "reps": comp_reps})
            plan.append({"dayOfWeek": day, "exerciseName": f_push, "sets": comp_sets, "reps": comp_reps})
            plan.append({"dayOfWeek": day, "exerciseName": f_pull, "sets": comp_sets, "reps": comp_reps})

    return plan


# ==============================================================================
# 2. MEAL POOLS & DIET BUILDERS
# ==============================================================================

MEAL_POOLS = {
    "NON_VEGETARIAN": {
        "BREAKFAST": [
            {"foodItem": "4 Egg whites + rolled oats with blueberries & chia seeds", "baseCal": 360, "baseProt": 30},
            {"foodItem": "3 Whole eggs scrambled + multigrain toast & avocado", "baseCal": 440, "baseProt": 26},
            {"foodItem": "Greek yogurt parfait with whey isolate, sliced banana & almonds", "baseCal": 380, "baseProt": 34},
            {"foodItem": "Omelette with turkey breast, spinach & cherry tomatoes", "baseCal": 350, "baseProt": 32},
            {"foodItem": "Protein pancakes topped with fresh strawberries & peanut butter", "baseCal": 460, "baseProt": 30}
        ],
        "LUNCH": [
            {"foodItem": "Grilled chicken breast + brown basmati rice & steamed broccoli", "baseCal": 520, "baseProt": 48},
            {"foodItem": "Baked salmon fillet + quinoa & grilled asparagus with olive oil", "baseCal": 560, "baseProt": 42},
            {"foodItem": "Lean ground beef bowl + sweet potato mash & sautéed bell peppers", "baseCal": 580, "baseProt": 45},
            {"foodItem": "Tuna & avocado whole-wheat wrap with mixed salad greens", "baseCal": 460, "baseProt": 38},
            {"foodItem": "Roast turkey breast + roasted baby potatoes & green beans", "baseCal": 490, "baseProt": 44}
        ],
        "DINNER": [
            {"foodItem": "Pan-seared cod / white fish + quinoa & roasted zucchini", "baseCal": 420, "baseProt": 40},
            {"foodItem": "Grilled chicken thigh skewer + brown rice & cucumber mint raita", "baseCal": 530, "baseProt": 42},
            {"foodItem": "Lean sirloin steak + steamed cauliflower mash & asparagus", "baseCal": 510, "baseProt": 46},
            {"foodItem": "Shrimp & vegetable stir-fry with jasmine rice & sesame oil", "baseCal": 460, "baseProt": 38},
            {"foodItem": "Herb baked chicken breast + mixed vegetable lentil soup", "baseCal": 440, "baseProt": 42}
        ],
        "SNACK": [
            {"foodItem": "Whey protein isolate shake + 1 medium banana", "baseCal": 240, "baseProt": 28},
            {"foodItem": "Low-fat cottage cheese + roasted almonds & walnuts", "baseCal": 210, "baseProt": 20},
            {"foodItem": "Hard-boiled eggs (2) + raw carrot & cucumber sticks with hummus", "baseCal": 190, "baseProt": 14},
            {"foodItem": "Greek yogurt + 1 scoop whey + crushed pumpkin seeds", "baseCal": 220, "baseProt": 26},
            {"foodItem": "Protein bar + handful of mixed roasted nuts", "baseCal": 250, "baseProt": 20}
        ]
    },
    "VEGETARIAN": {
        "BREAKFAST": [
            {"foodItem": "Rolled oats cooked in almond milk + whey/plant protein, chia seeds & berries", "baseCal": 380, "baseProt": 28},
            {"foodItem": "Paneer & tofu bhurji with bell peppers + 2 multigrain toast", "baseCal": 440, "baseProt": 28},
            {"foodItem": "Greek yogurt bowl with mixed nuts, hemp seeds & pomegranate", "baseCal": 360, "baseProt": 24},
            {"foodItem": "Sprouted moong dal chilla with mint chutney & paneer cubes", "baseCal": 390, "baseProt": 22},
            {"foodItem": "Oatmeal with natural peanut butter, flaxseeds & sliced banana", "baseCal": 460, "baseProt": 20}
        ],
        "LUNCH": [
            {"foodItem": "Grilled paneer / tofu steak + brown rice & yellow dal tadka", "baseCal": 550, "baseProt": 36},
            {"foodItem": "Soya chunks masala + jeera rice & cucumber tomato salad", "baseCal": 520, "baseProt": 42},
            {"foodItem": "Rajma (kidney bean) curry + quinoa & sautéed spinach", "baseCal": 480, "baseProt": 24},
            {"foodItem": "Tofu & vegetable whole-wheat wrap with avocado hummus", "baseCal": 460, "baseProt": 26},
            {"foodItem": "High-protein paneer tikka bowl with mixed roasted vegetables & millets", "baseCal": 530, "baseProt": 34}
        ],
        "DINNER": [
            {"foodItem": "Soya chunks and vegetable stir-fry + boiled sweet potatoes", "baseCal": 460, "baseProt": 38},
            {"foodItem": "Paneer curry + mixed dal & sautéed broccoli florets", "baseCal": 490, "baseProt": 32},
            {"foodItem": "Tofu stir-fry with mushrooms, bok choy & brown rice", "baseCal": 430, "baseProt": 28},
            {"foodItem": "Moong dal khichdi enriched with paneer cubes & ghee", "baseCal": 470, "baseProt": 26},
            {"foodItem": "Chickpea & avocado Mediterranean salad with crumbled feta cheese", "baseCal": 450, "baseProt": 22}
        ],
        "SNACK": [
            {"foodItem": "Plant protein shake + handful of roasted chana (chickpeas)", "baseCal": 230, "baseProt": 26},
            {"foodItem": "Greek yogurt with roasted almonds & chia seeds", "baseCal": 200, "baseProt": 18},
            {"foodItem": "Roasted makhana (foxnuts) + handful of walnuts", "baseCal": 180, "baseProt": 8},
            {"foodItem": "Paneer cubes tossed in chaat masala & olive oil", "baseCal": 220, "baseProt": 18},
            {"foodItem": "Peanut butter on rice cakes + green tea", "baseCal": 210, "baseProt": 10}
        ]
    }
}


def build_diet_plan(
    diet_label: str,
    algorithm: str,
    fitness_goal: str,
    activity_level: str,
    weight_kg: float,
    height_cm: float,
    age: int,
    gender: str,
    dietary_preference: str = "NON_VEGETARIAN",
    seed: Optional[int] = None
) -> List[Dict[str, Any]]:
    """
    Builds a complete personalized daily nutrition plan with controlled variation,
    calibrated macros, and exact caloric targets matching the member's profile.
    """
    if seed is not None:
        random.seed(seed)

    # 1. Compute Basal Metabolic Rate (Mifflin-St Jeor)
    if gender.upper() == "MALE":
        bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) + 5
    else:
        bmr = (10 * weight_kg) + (6.25 * height_cm) - (5 * age) - 161

    # Activity Multiplier
    act_mult = {
        "SEDENTARY": 1.2,
        "LIGHT": 1.375,
        "MODERATE": 1.55,
        "ACTIVE": 1.725,
        "VERY_ACTIVE": 1.9
    }.get(activity_level.upper(), 1.5)

    tdee = bmr * act_mult

    # Goal Calorie Adjustment
    if fitness_goal == "WEIGHT_LOSS":
        target_cal = round(tdee - 450)
        target_prot = round(weight_kg * 2.0)
    elif fitness_goal in ("MUSCLE_GAIN", "WEIGHT_GAIN"):
        target_cal = round(tdee + 350)
        target_prot = round(weight_kg * 2.2)
    elif fitness_goal == "ENDURANCE":
        target_cal = round(tdee + 150)
        target_prot = round(weight_kg * 1.6)
    else:  # MAINTENANCE
        target_cal = round(tdee)
        target_prot = round(weight_kg * 1.8)

    # 2. Select meal pool by preference
    is_veg = dietary_preference.upper() in ("VEGETARIAN", "VEGAN")
    pool_key = "VEGETARIAN" if is_veg else "NON_VEGETARIAN"
    pool = MEAL_POOLS[pool_key]

    # Algorithm nuance:
    # - RULE_BASED: Balanced caloric proportion across 4 meals (Breakfast 25%, Lunch 35%, Dinner 25%, Snack 15%)
    # - DECISION_TREE: Higher protein lunch/post-workout ratio with strict rounding
    # - RANDOM_FOREST: Dynamic distributed meal pacing with varied nutrient density
    if algorithm == "RULE_BASED":
        splits = [0.25, 0.35, 0.25, 0.15]
    elif algorithm == "DECISION_TREE":
        splits = [0.28, 0.32, 0.25, 0.15]
    else:  # RANDOM_FOREST
        r1, r2, r3, r4 = random.uniform(22, 28), random.uniform(30, 36), random.uniform(22, 28), random.uniform(12, 16)
        total_r = r1 + r2 + r3 + r4
        splits = [r1 / total_r, r2 / total_r, r3 / total_r, r4 / total_r]

    meal_types = ["BREAKFAST", "LUNCH", "DINNER", "SNACK"]
    plan = []

    for m_type, split_ratio in zip(meal_types, splits):
        options = pool[m_type]
        selected_option = random.choice(options)
        
        # Scale calories and protein to fit exact member targets
        meal_cal = round(target_cal * split_ratio)
        meal_prot = round(target_prot * split_ratio)

        plan.append({
            "mealType": m_type,
            "foodItem": selected_option["foodItem"],
            "calories": meal_cal,
            "proteinG": meal_prot
        })

    return plan


def get_workout_exercises(
    label: str,
    algorithm: str = "RULE_BASED",
    fitness_goal: str = "MUSCLE_GAIN",
    activity_level: str = "MODERATE",
    age: int = 25,
    bmi: float = 22.8,
    gender: str = "MALE"
) -> List[Dict[str, Any]]:
    """Entrypoint called by FastAPI app for workout recommendations."""
    return build_workout_plan(label, algorithm, fitness_goal, activity_level, age, bmi, gender)


def get_diet_meals(
    label: str,
    algorithm: str = "RULE_BASED",
    fitness_goal: str = "MUSCLE_GAIN",
    activity_level: str = "MODERATE",
    weight_kg: float = 70.0,
    height_cm: float = 175.0,
    age: int = 25,
    gender: str = "MALE",
    dietary_preference: str = "NON_VEGETARIAN"
) -> List[Dict[str, Any]]:
    """Entrypoint called by FastAPI app for diet recommendations."""
    return build_diet_plan(label, algorithm, fitness_goal, activity_level, weight_kg, height_cm, age, gender, dietary_preference)
