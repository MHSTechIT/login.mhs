-- Seed lookup + sample data (only runs when DB is empty)

-- reset identities so the hardcoded FK ids below are consistent
TRUNCATE companies, branches, departments, designations, shifts, holidays,
  leave_types, roles, screens, user_screen_access, employees, leave_requests,
  payroll, recruitment, transfers, grievances, support_tickets, news_events
  RESTART IDENTITY CASCADE;

INSERT INTO companies (name, code, email, phone, address) VALUES
  ('My Health School', 'MHS', 'info@myhealthschool.in', '+91 90000 00000', 'Chennai, India');

INSERT INTO branches (company_id, name, code, city, phone) VALUES
  (1, 'Head Office', 'HO', 'Chennai', '+91 90000 11111'),
  (1, 'Bangalore', 'BLR', 'Bangalore', '+91 90000 22222'),
  (1, 'Hyderabad', 'HYD', 'Hyderabad', '+91 90000 33333');

INSERT INTO departments (name, code) VALUES
  ('Engineering', 'ENG'),
  ('Human Resources', 'HR'),
  ('Operations', 'OPS'),
  ('Finance', 'FIN'),
  ('Education', 'EDU'),
  ('Immigration', 'IMM');

INSERT INTO designations (name, department_id) VALUES
  ('Senior Developer', 1),
  ('QA Engineer', 1),
  ('HR Executive', 2),
  ('HR Manager', 2),
  ('Operations Lead', 3),
  ('Accountant', 4),
  ('Counsellor', 5),
  ('Case Officer', 6);

INSERT INTO shifts (name, start_time, end_time) VALUES
  ('General', '09:30', '18:30'),
  ('Morning', '06:00', '14:00'),
  ('Night', '22:00', '06:00');

INSERT INTO holidays (name, holiday_date, type) VALUES
  ('New Year', '2026-01-01', 'Public'),
  ('Republic Day', '2026-01-26', 'National'),
  ('Independence Day', '2026-08-15', 'National');

INSERT INTO leave_types (name, code, days_allowed, paid) VALUES
  ('Casual Leave', 'CL', 12, true),
  ('Sick Leave', 'SL', 12, true),
  ('Earned Leave', 'EL', 15, true),
  ('Loss of Pay', 'LOP', 0, false);

INSERT INTO roles (name, level) VALUES
  ('Administrator', 1),
  ('Manager', 2),
  ('Team Lead', 3),
  ('Employee', 6);

INSERT INTO screens (name, module, url) VALUES
  ('Company', 'Masters', '/app/masters/company'),
  ('Branch', 'Masters', '/app/masters/branch'),
  ('Employee', 'Operations', '/app/operations/employee'),
  ('Leave Request', 'Operations', '/app/operations/leave-request'),
  ('Attendance Report', 'Reports', '/app/reports/attendance');

INSERT INTO employees (emp_code, first_name, last_name, email, phone, gender, date_of_joining, department_id, designation_id, branch_id, shift_id, role_id, status) VALUES
  ('EMP-1001', 'Arun', 'Kumar', 'arun@myhealthschool.in', '+91 90000 44441', 'Male', '2023-04-01', 1, 1, 1, 1, 4, 'Active'),
  ('EMP-1002', 'Priya', 'Sharma', 'priya@myhealthschool.in', '+91 90000 44442', 'Female', '2022-06-15', 2, 4, 1, 1, 2, 'Active'),
  ('EMP-1003', 'Mohammed', 'Ali', 'ali@myhealthschool.in', '+91 90000 44443', 'Male', '2024-01-10', 6, 8, 2, 1, 4, 'Active'),
  ('EMP-1004', 'Sneha', 'Reddy', 'sneha@myhealthschool.in', '+91 90000 44444', 'Female', '2023-09-05', 5, 7, 3, 1, 4, 'Active'),
  ('EMP-1005', 'Karthik', 'S', 'karthik@myhealthschool.in', '+91 90000 44445', 'Male', '2025-02-20', 1, 2, 1, 2, 3, 'Probation');

INSERT INTO leave_requests (employee_id, leave_type_id, from_date, to_date, days, reason, status) VALUES
  (3, 2, '2026-06-24', '2026-06-26', 3, 'Fever', 'Pending'),
  (4, 1, '2026-06-28', '2026-06-28', 1, 'Personal work', 'Approved'),
  (5, 3, '2026-07-01', '2026-07-03', 3, 'Family function', 'Pending');

INSERT INTO recruitment (position, department_id, openings, status) VALUES
  ('Frontend Developer', 1, 2, 'Open'),
  ('HR Executive', 2, 1, 'Open');

INSERT INTO news_events (title, body, event_date, type) VALUES
  ('Quarterly Town Hall', 'All-hands meeting for Q3.', '2026-07-10', 'Event'),
  ('New Wellness Program', 'Diabetes-reversal webinar series launches.', '2026-07-01', 'News');
