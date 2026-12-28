-- Student Management: MySQL 8 schema (one database per service).
-- Hibernate (ddl-auto=update) creates the same tables automatically; use this script for manual setup.

CREATE DATABASE IF NOT EXISTS student_db;
CREATE DATABASE IF NOT EXISTS course_db;
CREATE DATABASE IF NOT EXISTS marks_db;

USE student_db;
CREATE TABLE IF NOT EXISTS students (
    id            BIGINT AUTO_INCREMENT PRIMARY KEY,
    first_name    VARCHAR(50)  NOT NULL,
    last_name     VARCHAR(50)  NOT NULL,
    email         VARCHAR(100) NOT NULL,
    registered_at DATETIME(6),
    CONSTRAINT uk_students_email UNIQUE (email)
);

USE course_db;
CREATE TABLE IF NOT EXISTS courses (
    id      BIGINT AUTO_INCREMENT PRIMARY KEY,
    code    VARCHAR(20)  NOT NULL,
    title   VARCHAR(100) NOT NULL,
    credits INT          NOT NULL,
    CONSTRAINT uk_courses_code UNIQUE (code)
);

USE marks_db;
CREATE TABLE IF NOT EXISTS marks (
    id         BIGINT AUTO_INCREMENT PRIMARY KEY,
    student_id BIGINT      NOT NULL,
    course_id  BIGINT      NOT NULL,
    score      DOUBLE      NOT NULL,
    grade      VARCHAR(2)  NOT NULL,
    CONSTRAINT uk_marks_student_course UNIQUE (student_id, course_id)
);
