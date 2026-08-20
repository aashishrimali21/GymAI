-- =====================================================================
-- AI-Based Personalized Workout and Diet Recommendation System
-- Database: gym_ai_system
-- Engine: MySQL 8.x
-- =====================================================================

CREATE DATABASE IF NOT EXISTS gym_ai_system
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gym_ai_system;

-- =====================================================================
-- 1. USERS  (base identity for Admin / Trainer / Member)
-- =====================================================================
CREATE TABLE users (
    user_id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name       VARCHAR(100)   NOT NULL,
    email           VARCHAR(150)   NOT NULL UNIQUE,
    password_hash   VARCHAR(255)   NOT NULL,
    phone           VARCHAR(20),
    role            ENUM('ADMIN','TRAINER','MEMBER') NOT NULL,
    profile_photo_url VARCHAR(255),
    is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
                     ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role)
) ENGINE=InnoDB;

-- Password reset / email verification tokens
CREATE TABLE auth_tokens (
    token_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id      BIGINT NOT NULL,
    token        VARCHAR(255) NOT NULL UNIQUE,
    token_type   ENUM('EMAIL_VERIFY','PASSWORD_RESET') NOT NULL,
    expires_at   TIMESTAMP NOT NULL,
    created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_authtoken_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_authtoken_user (user_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 2. MEMBER PROFILE  (fitness-specific attributes used as AI input)
-- =====================================================================
CREATE TABLE member_profiles (
    member_profile_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id           BIGINT NOT NULL UNIQUE,
    date_of_birth     DATE,
    gender            ENUM('MALE','FEMALE','OTHER'),
    height_cm         DECIMAL(5,2),
    weight_kg         DECIMAL(5,2),
    activity_level    ENUM('SEDENTARY','LIGHT','MODERATE','ACTIVE','VERY_ACTIVE'),
    fitness_goal      ENUM('WEIGHT_LOSS','WEIGHT_GAIN','MUSCLE_GAIN','MAINTENANCE','ENDURANCE'),
    medical_conditions TEXT,
    assigned_trainer_id BIGINT,
    created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_memberprofile_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_memberprofile_trainer FOREIGN KEY (assigned_trainer_id)
        REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_memberprofile_trainer (assigned_trainer_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 3. TRAINER PROFILE
-- =====================================================================
CREATE TABLE trainer_profiles (
    trainer_profile_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id            BIGINT NOT NULL UNIQUE,
    specialization      VARCHAR(150),
    experience_years    INT,
    bio                 TEXT,
    CONSTRAINT fk_trainerprofile_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- =====================================================================
-- 4. MEMBERSHIP PLANS & MEMBERSHIPS
-- =====================================================================
CREATE TABLE membership_plans (
    plan_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    plan_name     VARCHAR(100) NOT NULL,
    duration_days INT NOT NULL,
    price         DECIMAL(10,2) NOT NULL,
    description   TEXT,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB;

CREATE TABLE memberships (
    membership_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id     BIGINT NOT NULL,
    plan_id       BIGINT NOT NULL,
    start_date    DATE NOT NULL,
    end_date      DATE NOT NULL,
    status        ENUM('ACTIVE','EXPIRED','CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_membership_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_membership_plan FOREIGN KEY (plan_id)
        REFERENCES membership_plans(plan_id) ON DELETE RESTRICT,
    INDEX idx_membership_member (member_id),
    INDEX idx_membership_status (status)
) ENGINE=InnoDB;

-- =====================================================================
-- 5. PAYMENTS
-- =====================================================================
CREATE TABLE payments (
    payment_id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    membership_id   BIGINT NOT NULL,
    member_id       BIGINT NOT NULL,
    amount          DECIMAL(10,2) NOT NULL,
    payment_method  ENUM('CARD','UPI','CASH','NET_BANKING') NOT NULL,
    payment_status  ENUM('SUCCESS','PENDING','FAILED','REFUNDED') NOT NULL DEFAULT 'PENDING',
    transaction_ref VARCHAR(150),
    paid_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_membership FOREIGN KEY (membership_id)
        REFERENCES memberships(membership_id) ON DELETE CASCADE,
    CONSTRAINT fk_payment_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_payment_member (member_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 6. ATTENDANCE
-- =====================================================================
CREATE TABLE attendance (
    attendance_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id     BIGINT NOT NULL,
    trainer_id    BIGINT,
    session_date  DATE NOT NULL,
    check_in      TIME,
    check_out     TIME,
    CONSTRAINT fk_attendance_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_attendance_trainer FOREIGN KEY (trainer_id)
        REFERENCES users(user_id) ON DELETE SET NULL,
    UNIQUE KEY uq_attendance_member_date (member_id, session_date),
    INDEX idx_attendance_date (session_date)
) ENGINE=InnoDB;

-- =====================================================================
-- 7. WORKOUT PLANS
-- =====================================================================
CREATE TABLE workout_plans (
    workout_plan_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id       BIGINT NOT NULL,
    trainer_id      BIGINT,
    generated_by    ENUM('AI','TRAINER') NOT NULL DEFAULT 'AI',
    algorithm_used  ENUM('RULE_BASED','DECISION_TREE','RANDOM_FOREST') DEFAULT NULL,
    goal            VARCHAR(100),
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_workoutplan_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_workoutplan_trainer FOREIGN KEY (trainer_id)
        REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_workoutplan_member (member_id)
) ENGINE=InnoDB;

CREATE TABLE workout_plan_exercises (
    exercise_id     BIGINT AUTO_INCREMENT PRIMARY KEY,
    workout_plan_id BIGINT NOT NULL,
    day_of_week     ENUM('MON','TUE','WED','THU','FRI','SAT','SUN') NOT NULL,
    exercise_name   VARCHAR(150) NOT NULL,
    sets            INT,
    reps            INT,
    duration_minutes INT,
    notes           VARCHAR(255),
    CONSTRAINT fk_exercise_plan FOREIGN KEY (workout_plan_id)
        REFERENCES workout_plans(workout_plan_id) ON DELETE CASCADE,
    INDEX idx_exercise_plan (workout_plan_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 8. DIET PLANS
-- =====================================================================
CREATE TABLE diet_plans (
    diet_plan_id    BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id       BIGINT NOT NULL,
    trainer_id      BIGINT,
    generated_by    ENUM('AI','TRAINER') NOT NULL DEFAULT 'AI',
    algorithm_used  ENUM('RULE_BASED','DECISION_TREE','RANDOM_FOREST') DEFAULT NULL,
    total_calories  DECIMAL(7,2),
    total_protein_g DECIMAL(6,2),
    water_intake_ml INT,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_dietplan_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_dietplan_trainer FOREIGN KEY (trainer_id)
        REFERENCES users(user_id) ON DELETE SET NULL,
    INDEX idx_dietplan_member (member_id)
) ENGINE=InnoDB;

CREATE TABLE diet_plan_meals (
    meal_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    diet_plan_id  BIGINT NOT NULL,
    meal_type     ENUM('BREAKFAST','LUNCH','DINNER','SNACK') NOT NULL,
    food_item     VARCHAR(150) NOT NULL,
    calories      DECIMAL(6,2),
    protein_g     DECIMAL(6,2),
    carbs_g       DECIMAL(6,2),
    fats_g        DECIMAL(6,2),
    CONSTRAINT fk_meal_plan FOREIGN KEY (diet_plan_id)
        REFERENCES diet_plans(diet_plan_id) ON DELETE CASCADE,
    INDEX idx_meal_plan (diet_plan_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 9. PROGRESS TRACKING
-- =====================================================================
CREATE TABLE progress_logs (
    progress_id       BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id         BIGINT NOT NULL,
    log_date          DATE NOT NULL,
    weight_kg         DECIMAL(5,2),
    body_fat_percent  DECIMAL(4,2),
    bmi               DECIMAL(4,2),
    photo_url         VARCHAR(255),
    notes             VARCHAR(255),
    CONSTRAINT fk_progress_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    UNIQUE KEY uq_progress_member_date (member_id, log_date)
) ENGINE=InnoDB;

-- =====================================================================
-- 10. AI RECOMMENDATION LOGS  (feeds the research comparison metrics)
-- =====================================================================
CREATE TABLE ai_recommendation_logs (
    log_id             BIGINT AUTO_INCREMENT PRIMARY KEY,
    member_id          BIGINT NOT NULL,
    recommendation_type ENUM('WORKOUT','DIET') NOT NULL,
    algorithm_used     ENUM('RULE_BASED','DECISION_TREE','RANDOM_FOREST') NOT NULL,
    input_features     JSON,
    output_result      JSON,
    execution_time_ms  INT,
    accuracy_score     DECIMAL(5,4),
    precision_score    DECIMAL(5,4),
    recall_score       DECIMAL(5,4),
    f1_score           DECIMAL(5,4),
    user_satisfaction_rating TINYINT,
    created_at         TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_airec_member FOREIGN KEY (member_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_airec_algorithm (algorithm_used),
    INDEX idx_airec_member (member_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 11. NOTIFICATIONS
-- =====================================================================
CREATE TABLE notifications (
    notification_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    title           VARCHAR(150),
    message         VARCHAR(500) NOT NULL,
    is_read         BOOLEAN NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notification_user FOREIGN KEY (user_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_notification_user (user_id)
) ENGINE=InnoDB;

-- =====================================================================
-- 12. CHAT MESSAGES (Trainer <-> Member)
-- =====================================================================
CREATE TABLE chat_messages (
    message_id   BIGINT AUTO_INCREMENT PRIMARY KEY,
    sender_id    BIGINT NOT NULL,
    receiver_id  BIGINT NOT NULL,
    message      TEXT NOT NULL,
    is_read      BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_chat_sender FOREIGN KEY (sender_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    CONSTRAINT fk_chat_receiver FOREIGN KEY (receiver_id)
        REFERENCES users(user_id) ON DELETE CASCADE,
    INDEX idx_chat_sender_receiver (sender_id, receiver_id)
) ENGINE=InnoDB;

-- =====================================================================
-- SAMPLE DATA
-- =====================================================================
INSERT INTO users (full_name, email, password_hash, phone, role, is_email_verified)
VALUES
('System Admin', 'admin@gymai.com', '$2a$10$iWdbULbwszKNwe7UA./nuuGRAQPhceepBtAipuWS0N5iCQVIm78ye', '9000000001', 'ADMIN', TRUE),
('Rahul Trainer', 'rahul.trainer@gymai.com', '$2a$10$dy6bsjX6Bv8RsUCTHfiveOAtHFL8lafbafTKm2hglvpds1JFkI8xO', '9000000002', 'TRAINER', TRUE),
('Priya Member', 'priya.member@gymai.com', '$2a$10$sF0tmQXA05synbtuzMJxNOoh1RXE4xUar5sJqe5cYG80ZkzkKlsg.', '9000000003', 'MEMBER', TRUE);

INSERT INTO trainer_profiles (user_id, specialization, experience_years, bio)
VALUES (2, 'Strength & Conditioning', 5, 'Certified strength coach specializing in hypertrophy programs.');

INSERT INTO member_profiles (user_id, date_of_birth, gender, height_cm, weight_kg, activity_level, fitness_goal, assigned_trainer_id)
VALUES (3, '2000-05-14', 'FEMALE', 162.50, 60.00, 'MODERATE', 'WEIGHT_LOSS', 2);

INSERT INTO membership_plans (plan_name, duration_days, price, description)
VALUES
('Monthly Basic', 30, 999.00, 'Gym access with basic amenities'),
('Quarterly Pro', 90, 2499.00, 'Includes trainer sessions and diet plan'),
('Annual Premium', 365, 8999.00, 'Full access with AI recommendations and progress tracking');

INSERT INTO memberships (member_id, plan_id, start_date, end_date, status)
VALUES (3, 2, '2026-07-01', '2026-09-29', 'ACTIVE');

INSERT INTO payments (membership_id, member_id, amount, payment_method, payment_status, transaction_ref)
VALUES (1, 3, 2499.00, 'UPI', 'SUCCESS', 'TXN20260701001');
