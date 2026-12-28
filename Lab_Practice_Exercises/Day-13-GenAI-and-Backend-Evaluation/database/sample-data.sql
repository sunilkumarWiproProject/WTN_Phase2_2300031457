USE student_db;
INSERT INTO students (first_name, last_name, email, registered_at) VALUES
 ('Asha',  'Rao',   'asha@example.com',  NOW()),
 ('Ravi',  'Kumar', 'ravi@example.com',  NOW()),
 ('Meena', 'Iyer',  'meena@example.com', NOW());

USE course_db;
INSERT INTO courses (code, title, credits) VALUES
 ('CS101', 'Introduction to Computer Science', 4),
 ('MA101', 'Engineering Mathematics',          3),
 ('PH101', 'Physics',                          3);

USE marks_db;
INSERT INTO marks (student_id, course_id, score, grade) VALUES
 (1, 1, 92, 'A'),
 (1, 2, 78, 'C'),
 (2, 1, 85, 'B'),
 (2, 3, 55, 'F'),
 (3, 1, 67, 'D');
