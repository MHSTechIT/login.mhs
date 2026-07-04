-- ============================================================
-- HRMS schema (idempotent)
-- ============================================================

CREATE OR REPLACE FUNCTION set_updated_at() RETURNS trigger AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- ───────────── Masters ─────────────
CREATE TABLE IF NOT EXISTS companies (
  id serial PRIMARY KEY,
  name text NOT NULL,
  code text UNIQUE,
  email text,
  phone text,
  address text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS branches (
  id serial PRIMARY KEY,
  company_id int REFERENCES companies(id) ON DELETE SET NULL,
  name text NOT NULL,
  code text,
  city text,
  phone text,
  address text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS departments (
  id serial PRIMARY KEY,
  name text NOT NULL,
  code text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS designations (
  id serial PRIMARY KEY,
  name text NOT NULL,
  department_id int REFERENCES departments(id) ON DELETE SET NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS shifts (
  id serial PRIMARY KEY,
  name text NOT NULL,
  start_time text,
  end_time text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS holidays (
  id serial PRIMARY KEY,
  name text NOT NULL,
  holiday_date date NOT NULL,
  type text DEFAULT 'Public',
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leave_types (
  id serial PRIMARY KEY,
  name text NOT NULL,
  code text,
  days_allowed numeric DEFAULT 0,
  paid boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS roles (
  id serial PRIMARY KEY,
  name text NOT NULL,
  level int DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS screens (
  id serial PRIMARY KEY,
  name text NOT NULL,
  module text,
  url text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_screen_access (
  id serial PRIMARY KEY,
  role_id int REFERENCES roles(id) ON DELETE CASCADE,
  screen_id int REFERENCES screens(id) ON DELETE CASCADE,
  can_view boolean DEFAULT true,
  can_edit boolean DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role_id, screen_id)
);

-- ───────────── Operations ─────────────
CREATE TABLE IF NOT EXISTS employees (
  id serial PRIMARY KEY,
  emp_code text UNIQUE NOT NULL,
  first_name text NOT NULL,
  last_name text,
  email text,
  phone text,
  gender text,
  dob date,
  date_of_joining date,
  department_id int REFERENCES departments(id) ON DELETE SET NULL,
  designation_id int REFERENCES designations(id) ON DELETE SET NULL,
  branch_id int REFERENCES branches(id) ON DELETE SET NULL,
  shift_id int REFERENCES shifts(id) ON DELETE SET NULL,
  role_id int REFERENCES roles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'Active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS leave_requests (
  id serial PRIMARY KEY,
  employee_id int REFERENCES employees(id) ON DELETE CASCADE,
  leave_type_id int REFERENCES leave_types(id) ON DELETE SET NULL,
  from_date date NOT NULL,
  to_date date NOT NULL,
  days numeric,
  reason text,
  status text NOT NULL DEFAULT 'Pending',
  approver_note text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payroll (
  id serial PRIMARY KEY,
  employee_id int REFERENCES employees(id) ON DELETE CASCADE,
  period text NOT NULL,
  basic numeric DEFAULT 0,
  allowances numeric DEFAULT 0,
  deductions numeric DEFAULT 0,
  net numeric DEFAULT 0,
  status text DEFAULT 'Draft',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS recruitment (
  id serial PRIMARY KEY,
  position text NOT NULL,
  department_id int REFERENCES departments(id) ON DELETE SET NULL,
  openings int DEFAULT 1,
  status text DEFAULT 'Open',
  posted_at date DEFAULT current_date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transfers (
  id serial PRIMARY KEY,
  employee_id int REFERENCES employees(id) ON DELETE CASCADE,
  from_branch_id int REFERENCES branches(id) ON DELETE SET NULL,
  to_branch_id int REFERENCES branches(id) ON DELETE SET NULL,
  effective_date date,
  reason text,
  status text DEFAULT 'Pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS grievances (
  id serial PRIMARY KEY,
  employee_id int REFERENCES employees(id) ON DELETE CASCADE,
  subject text NOT NULL,
  description text,
  status text DEFAULT 'Open',
  raised_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS support_tickets (
  id serial PRIMARY KEY,
  employee_id int REFERENCES employees(id) ON DELETE SET NULL,
  subject text NOT NULL,
  category text,
  priority text DEFAULT 'Medium',
  status text DEFAULT 'Open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS news_events (
  id serial PRIMARY KEY,
  title text NOT NULL,
  body text,
  event_date date,
  type text DEFAULT 'News',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ───────────── employee extended profile fields ─────────────
ALTER TABLE employees
  ADD COLUMN IF NOT EXISTS prefix text,
  ADD COLUMN IF NOT EXISTS company_id int REFERENCES companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS confirmation_date date,
  ADD COLUMN IF NOT EXISTS relieving_month text,
  ADD COLUMN IF NOT EXISTS employment_type text,
  ADD COLUMN IF NOT EXISTS employment_mode text,
  ADD COLUMN IF NOT EXISTS reporting_manager text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS educational_qualifications text,
  ADD COLUMN IF NOT EXISTS degree text,
  ADD COLUMN IF NOT EXISTS total_experience text,
  ADD COLUMN IF NOT EXISTS experience_mhs text,
  ADD COLUMN IF NOT EXISTS age int,
  ADD COLUMN IF NOT EXISTS spouse_name text,
  ADD COLUMN IF NOT EXISTS spouse_dob date,
  ADD COLUMN IF NOT EXISTS father_mother_name text,
  ADD COLUMN IF NOT EXISTS blood_group text,
  ADD COLUMN IF NOT EXISTS personal_mobile text,
  ADD COLUMN IF NOT EXISTS mhs_email text,
  ADD COLUMN IF NOT EXISTS personal_email text,
  ADD COLUMN IF NOT EXISTS local_address text,
  ADD COLUMN IF NOT EXISTS permanent_address text,
  ADD COLUMN IF NOT EXISTS emergency_contact_name text,
  ADD COLUMN IF NOT EXISTS emergency_contact_number text,
  ADD COLUMN IF NOT EXISTS pan text,
  ADD COLUMN IF NOT EXISTS aadhar_no text,
  ADD COLUMN IF NOT EXISTS uan_no text,
  ADD COLUMN IF NOT EXISTS ctc text,
  ADD COLUMN IF NOT EXISTS bank_account text,
  ADD COLUMN IF NOT EXISTS ifsc_code text,
  ADD COLUMN IF NOT EXISTS bank_name text,
  ADD COLUMN IF NOT EXISTS password_hash text,
  ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT true;

-- ───────────── auto updated_at triggers ─────────────
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'companies','branches','departments','designations','shifts','holidays',
    'leave_types','roles','screens','user_screen_access','employees',
    'leave_requests','payroll','recruitment','transfers','grievances',
    'support_tickets','news_events'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_updated_at ON %I', t);
    EXECUTE format('CREATE TRIGGER trg_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()', t);
  END LOOP;
END $$;
