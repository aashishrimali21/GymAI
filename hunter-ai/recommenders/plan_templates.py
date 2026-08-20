"""
Maps a recommendation label (e.g. "PUSH_PULL_LEGS") to an actual
structured plan the Spring Boot backend / Angular frontend can render --
matching the shape of WorkoutPlanRequest / DietPlanRequest in the
backend so the AI service's output can be forwarded directly.
"""

WORKOUT_TEMPLATES = {
    "FULL_BODY": [
        {"dayOfWeek": "MON", "exerciseName": "Squats", "sets": 3, "reps": 12},
        {"dayOfWeek": "MON", "exerciseName": "Push-ups", "sets": 3, "reps": 15},
        {"dayOfWeek": "WED", "exerciseName": "Deadlifts", "sets": 3, "reps": 10},
        {"dayOfWeek": "WED", "exerciseName": "Pull-ups", "sets": 3, "reps": 8},
        {"dayOfWeek": "FRI", "exerciseName": "Lunges", "sets": 3, "reps": 12},
        {"dayOfWeek": "FRI", "exerciseName": "Plank", "sets": 3, "durationMinutes": 1},
    ],
    "UPPER_LOWER": [
        {"dayOfWeek": "MON", "exerciseName": "Bench Press", "sets": 4, "reps": 8},
        {"dayOfWeek": "MON", "exerciseName": "Bent-over Row", "sets": 4, "reps": 10},
        {"dayOfWeek": "TUE", "exerciseName": "Back Squat", "sets": 4, "reps": 8},
        {"dayOfWeek": "TUE", "exerciseName": "Romanian Deadlift", "sets": 3, "reps": 10},
        {"dayOfWeek": "THU", "exerciseName": "Overhead Press", "sets": 4, "reps": 8},
        {"dayOfWeek": "FRI", "exerciseName": "Leg Press", "sets": 4, "reps": 10},
    ],
    "PUSH_PULL_LEGS": [
        {"dayOfWeek": "MON", "exerciseName": "Incline Bench Press", "sets": 4, "reps": 8},
        {"dayOfWeek": "TUE", "exerciseName": "Weighted Pull-ups", "sets": 4, "reps": 6},
        {"dayOfWeek": "WED", "exerciseName": "Barbell Squat", "sets": 4, "reps": 8},
        {"dayOfWeek": "THU", "exerciseName": "Dumbbell Shoulder Press", "sets": 3, "reps": 10},
        {"dayOfWeek": "FRI", "exerciseName": "Barbell Row", "sets": 4, "reps": 8},
        {"dayOfWeek": "SAT", "exerciseName": "Leg Curl", "sets": 3, "reps": 12},
    ],
    "CARDIO_FOCUS": [
        {"dayOfWeek": "MON", "exerciseName": "Treadmill Run", "durationMinutes": 30},
        {"dayOfWeek": "TUE", "exerciseName": "Cycling", "durationMinutes": 25},
        {"dayOfWeek": "THU", "exerciseName": "HIIT Circuit", "durationMinutes": 20},
        {"dayOfWeek": "SAT", "exerciseName": "Swimming", "durationMinutes": 30},
    ],
    "STRENGTH_FOCUS": [
        {"dayOfWeek": "MON", "exerciseName": "Barbell Squat", "sets": 5, "reps": 5},
        {"dayOfWeek": "WED", "exerciseName": "Deadlift", "sets": 5, "reps": 5},
        {"dayOfWeek": "FRI", "exerciseName": "Bench Press", "sets": 5, "reps": 5},
    ],
}

DIET_TEMPLATES = {
    "HIGH_PROTEIN_DEFICIT": [
        {"mealType": "BREAKFAST", "foodItem": "Egg whites + oats", "calories": 350, "proteinG": 30},
        {"mealType": "LUNCH", "foodItem": "Grilled chicken + salad", "calories": 450, "proteinG": 45},
        {"mealType": "DINNER", "foodItem": "Baked fish + steamed vegetables", "calories": 400, "proteinG": 40},
        {"mealType": "SNACK", "foodItem": "Greek yogurt", "calories": 150, "proteinG": 15},
    ],
    "HIGH_PROTEIN_SURPLUS": [
        {"mealType": "BREAKFAST", "foodItem": "Whole eggs + whole wheat toast + peanut butter", "calories": 600, "proteinG": 35},
        {"mealType": "LUNCH", "foodItem": "Chicken + rice + avocado", "calories": 750, "proteinG": 50},
        {"mealType": "DINNER", "foodItem": "Beef + sweet potato", "calories": 700, "proteinG": 45},
        {"mealType": "SNACK", "foodItem": "Protein shake + banana", "calories": 350, "proteinG": 30},
    ],
    "BALANCED_MAINTENANCE": [
        {"mealType": "BREAKFAST", "foodItem": "Oatmeal + fruit", "calories": 400, "proteinG": 15},
        {"mealType": "LUNCH", "foodItem": "Turkey sandwich + salad", "calories": 550, "proteinG": 30},
        {"mealType": "DINNER", "foodItem": "Grilled salmon + quinoa", "calories": 550, "proteinG": 35},
        {"mealType": "SNACK", "foodItem": "Mixed nuts", "calories": 200, "proteinG": 8},
    ],
    "LOW_CARB": [
        {"mealType": "BREAKFAST", "foodItem": "Omelette with vegetables", "calories": 350, "proteinG": 25},
        {"mealType": "LUNCH", "foodItem": "Chicken Caesar salad (no croutons)", "calories": 450, "proteinG": 40},
        {"mealType": "DINNER", "foodItem": "Grilled steak + broccoli", "calories": 500, "proteinG": 45},
        {"mealType": "SNACK", "foodItem": "Cheese and cucumber slices", "calories": 180, "proteinG": 10},
    ],
    "ENDURANCE_CARB_LOAD": [
        {"mealType": "BREAKFAST", "foodItem": "Banana pancakes + honey", "calories": 550, "proteinG": 15},
        {"mealType": "LUNCH", "foodItem": "Pasta with chicken", "calories": 700, "proteinG": 35},
        {"mealType": "DINNER", "foodItem": "Rice + grilled fish + vegetables", "calories": 600, "proteinG": 35},
        {"mealType": "SNACK", "foodItem": "Energy bar + dried fruit", "calories": 250, "proteinG": 8},
    ],
}


def get_workout_exercises(label: str):
    return WORKOUT_TEMPLATES.get(label, WORKOUT_TEMPLATES["FULL_BODY"])


def get_diet_meals(label: str):
    return DIET_TEMPLATES.get(label, DIET_TEMPLATES["BALANCED_MAINTENANCE"])
