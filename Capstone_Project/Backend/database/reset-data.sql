-- Removes ALL application data and keeps only the administrator account.
-- Run:  mysql -u root -p < database/reset-data.sql
-- Take a backup first, for example:
--   mysqldump -u root -p --databases auth_db question_db exam_db assessment_db result_db notification_db > backup.sql

SET FOREIGN_KEY_CHECKS = 0;

TRUNCATE TABLE question_db.questions;

TRUNCATE TABLE exam_db.exam_questions;
TRUNCATE TABLE exam_db.exams;

TRUNCATE TABLE assessment_db.attempt_answers;
TRUNCATE TABLE assessment_db.attempts;

TRUNCATE TABLE result_db.results;

TRUNCATE TABLE notification_db.notifications;

DELETE FROM auth_db.users WHERE role <> 'ADMIN';

SET FOREIGN_KEY_CHECKS = 1;

-- Next new user gets the next free id after the admin.
ALTER TABLE auth_db.users AUTO_INCREMENT = 2;
