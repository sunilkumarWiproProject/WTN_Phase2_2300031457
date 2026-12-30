-- =====================================================================
-- Online Examination and Assessment System - MySQL 8 schema
-- One database per microservice (database-per-service pattern).
-- Run:  mysql -u root -p < database/schema.sql
-- The services also create/upgrade these tables themselves (ddl-auto=update),
-- so this script is the documented reference schema.
-- =====================================================================

-- ---------------------------------------------------------------- auth-service
CREATE DATABASE IF NOT EXISTS auth_db;
USE auth_db;

CREATE TABLE IF NOT EXISTS users (
    id            BIGINT       NOT NULL AUTO_INCREMENT,
    username      VARCHAR(50)  NOT NULL,
    email         VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,          -- BCrypt hash, never plain text
    full_name     VARCHAR(100) NOT NULL,
    role          VARCHAR(20)  NOT NULL,          -- ADMIN | FACULTY | STUDENT
    status        VARCHAR(20)  NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | PENDING (self-registered faculty) | REJECTED
    created_at    DATETIME(6)  NOT NULL,
    reviewed_by   VARCHAR(50),                    -- admin who approved/rejected
    reviewed_at   DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_username (username),
    UNIQUE KEY uk_users_email (email)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------- question-service
CREATE DATABASE IF NOT EXISTS question_db;
USE question_db;

CREATE TABLE IF NOT EXISTS questions (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    type           VARCHAR(20)   NOT NULL,        -- MCQ | PROGRAMMING
    subject        VARCHAR(100)  NOT NULL,
    topic          VARCHAR(100),
    difficulty     VARCHAR(10)   NOT NULL,        -- EASY | MEDIUM | HARD
    text           VARCHAR(4000) NOT NULL,
    marks          INT           NOT NULL,
    option_a       VARCHAR(500),
    option_b       VARCHAR(500),
    option_c       VARCHAR(500),
    option_d       VARCHAR(500),
    correct_option VARCHAR(1),                    -- A-D, MCQ only
    sample_input   VARCHAR(2000),                 -- PROGRAMMING only
    sample_output  VARCHAR(2000),
    created_by     VARCHAR(50)   NOT NULL,
    created_at     DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_questions_filter (subject, type, difficulty)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------- exam-service
CREATE DATABASE IF NOT EXISTS exam_db;
USE exam_db;

CREATE TABLE IF NOT EXISTS exams (
    id               BIGINT        NOT NULL AUTO_INCREMENT,
    title            VARCHAR(200)  NOT NULL,
    subject          VARCHAR(100)  NOT NULL,
    description      VARCHAR(1000),
    duration_minutes INT           NOT NULL,
    start_time       DATETIME(6),
    end_time         DATETIME(6),
    total_marks      INT           NOT NULL,
    status           VARCHAR(20)   NOT NULL,      -- DRAFT | SCHEDULED
    created_by       VARCHAR(50)   NOT NULL,
    created_at       DATETIME(6)   NOT NULL,
    PRIMARY KEY (id)
) ENGINE = InnoDB;

-- Snapshot of each question at exam-creation time (question_id refers to question_db.questions)
CREATE TABLE IF NOT EXISTS exam_questions (
    id             BIGINT        NOT NULL AUTO_INCREMENT,
    exam_id        BIGINT        NOT NULL,
    question_id    BIGINT        NOT NULL,
    type           VARCHAR(20)   NOT NULL,
    text           VARCHAR(4000) NOT NULL,
    marks          INT           NOT NULL,
    option_a       VARCHAR(500),
    option_b       VARCHAR(500),
    option_c       VARCHAR(500),
    option_d       VARCHAR(500),
    correct_option VARCHAR(1),
    sample_input   VARCHAR(2000),
    sample_output  VARCHAR(2000),
    position       INT           NOT NULL,
    PRIMARY KEY (id),
    KEY idx_exam_questions_exam (exam_id),
    CONSTRAINT fk_exam_questions_exam FOREIGN KEY (exam_id) REFERENCES exams (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------- assessment-service
CREATE DATABASE IF NOT EXISTS assessment_db;
USE assessment_db;

CREATE TABLE IF NOT EXISTS attempts (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    exam_id        BIGINT       NOT NULL,
    exam_title     VARCHAR(200) NOT NULL,
    student_id     BIGINT       NOT NULL,
    student_name   VARCHAR(100) NOT NULL,
    student_email  VARCHAR(100),
    started_at     DATETIME(6)  NOT NULL,
    deadline       DATETIME(6)  NOT NULL,         -- min(start + duration, exam end)
    submitted_at   DATETIME(6),
    status         VARCHAR(20)  NOT NULL,         -- IN_PROGRESS | SUBMITTED | AUTO_SUBMITTED
    score          INT,
    total_marks    INT,
    pending_review BIT          NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_attempt_exam_student (exam_id, student_id),   -- one attempt per student per exam
    KEY idx_attempts_deadline (status, deadline)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS attempt_answers (
    id               BIGINT         NOT NULL AUTO_INCREMENT,
    attempt_id       BIGINT         NOT NULL,
    exam_question_id BIGINT         NOT NULL,
    selected_option  VARCHAR(1),
    code_answer      VARCHAR(10000),
    question_type    VARCHAR(20),
    question_text    VARCHAR(4000),
    max_marks        INT,
    correct_option   VARCHAR(1),
    marks_awarded    INT,                          -- NULL = awaiting manual grading
    PRIMARY KEY (id),
    UNIQUE KEY uk_answer_attempt_question (attempt_id, exam_question_id),
    CONSTRAINT fk_answers_attempt FOREIGN KEY (attempt_id) REFERENCES attempts (id) ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------- result-service
CREATE DATABASE IF NOT EXISTS result_db;
USE result_db;

CREATE TABLE IF NOT EXISTS results (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    attempt_id     BIGINT       NOT NULL,
    exam_id        BIGINT       NOT NULL,
    exam_title     VARCHAR(200) NOT NULL,
    student_id     BIGINT       NOT NULL,
    student_name   VARCHAR(100) NOT NULL,
    score          INT          NOT NULL,
    total_marks    INT          NOT NULL,
    percentage     DOUBLE       NOT NULL,
    grade          VARCHAR(3)   NOT NULL,         -- A+ A B C D E F
    passed         BIT          NOT NULL,
    pending_review BIT          NOT NULL,
    status         VARCHAR(20),
    submitted_at   DATETIME(6),
    updated_at     DATETIME(6)  NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_results_attempt (attempt_id),   -- makes Kafka redelivery idempotent
    KEY idx_results_exam (exam_id),
    KEY idx_results_student (student_id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------- notification-service
CREATE DATABASE IF NOT EXISTS notification_db;
USE notification_db;

CREATE TABLE IF NOT EXISTS notifications (
    id          BIGINT        NOT NULL AUTO_INCREMENT,
    user_id     BIGINT,                           -- personal notification
    target_role VARCHAR(20),                      -- or broadcast to a role
    type        VARCHAR(30)   NOT NULL,           -- WELCOME | EXAM_SCHEDULED | RESULT
    title       VARCHAR(200)  NOT NULL,
    message     VARCHAR(1000) NOT NULL,
    created_at  DATETIME(6)   NOT NULL,
    PRIMARY KEY (id),
    KEY idx_notifications_user (user_id),
    KEY idx_notifications_role (target_role)
) ENGINE = InnoDB;
