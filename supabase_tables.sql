CREATE TABLE IF NOT EXISTS users (
  id BIGSERIAL PRIMARY KEY,
  bn_number TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  major TEXT NOT NULL,
  initial TEXT UNIQUE,
  nim TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL,
  hashed_password TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TABLE IF NOT EXISTS transactions (
    id BIGSERIAL PRIMARY KEY,
    subject_code VARCHAR(50) NOT NULL,
    subject_name VARCHAR(255) NOT NULL,
    class_codes TEXT[] NOT NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    room_number VARCHAR(50) NOT NULL,
    campus VARCHAR(100) NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled',
    created_by_initial VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    case_file_url TEXT,
    notes TEXT,
    is_verified BOOLEAN DEFAULT FALSE,
    assigned_class TEXT
);

CREATE TABLE IF NOT EXISTS student_transactions (
    id BIGSERIAL PRIMARY KEY,
    transaction_id BIGINT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    nim VARCHAR(50) NOT NULL,
    seat_number VARCHAR(10) NOT NULL,
    status VARCHAR(50) DEFAULT 'assigned',
    assigned_at TIMESTAMP DEFAULT NOW(),
    answer_file_path TEXT,
    finalized_at TIMESTAMP,
    name TEXT,
    is_finalized BOOLEAN DEFAULT FALSE,
    time_extension INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS proctor_assignments (
    id BIGSERIAL PRIMARY KEY,
    transaction_id BIGINT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    assistant_initial VARCHAR(50) NOT NULL,
    assistant_nim VARCHAR(50),
    assistant_generation VARCHAR(4),
    workload_hours INT NOT NULL,
    assigned_by_nim VARCHAR(50),
    status VARCHAR(50) DEFAULT 'assigned',
    assigned_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS student_schedules (
    id BIGSERIAL PRIMARY KEY,
    nim VARCHAR(50) NOT NULL,
    transaction_id BIGINT REFERENCES transactions(id) ON DELETE CASCADE,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    subject_code VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assistant_schedules (
    id BIGSERIAL PRIMARY KEY,
    assistant_initial VARCHAR(50) NOT NULL,
    transaction_id BIGINT REFERENCES transactions(id) ON DELETE CASCADE,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    subject_code VARCHAR(50) NOT NULL,
    schedule_type VARCHAR(50) DEFAULT 'proctoring',
    created_at TIMESTAMP DEFAULT NOW()
);

ALTER TABLE transactions
  DROP CONSTRAINT IF EXISTS fk_transactions_created_by,
  ADD CONSTRAINT fk_transactions_created_by
  FOREIGN KEY (created_by_initial)
  REFERENCES users(initial)
  ON DELETE SET NULL;

ALTER TABLE student_transactions
  DROP CONSTRAINT IF EXISTS fk_student_transactions_nim,
  ADD CONSTRAINT fk_student_transactions_nim
  FOREIGN KEY (nim)
  REFERENCES users(nim)
  ON DELETE CASCADE;

ALTER TABLE student_schedules
  DROP CONSTRAINT IF EXISTS fk_student_schedules_nim,
  ADD CONSTRAINT fk_student_schedules_nim
  FOREIGN KEY (nim)
  REFERENCES users(nim)
  ON DELETE CASCADE;

ALTER TABLE proctor_assignments
  DROP CONSTRAINT IF EXISTS fk_proctor_assignments_initial,
  ADD CONSTRAINT fk_proctor_assignments_initial
  FOREIGN KEY (assistant_initial)
  REFERENCES users(initial)
  ON DELETE CASCADE;

ALTER TABLE proctor_assignments
  DROP CONSTRAINT IF EXISTS fk_proctor_assignments_nim,
  ADD CONSTRAINT fk_proctor_assignments_nim
  FOREIGN KEY (assistant_nim)
  REFERENCES users(nim)
  ON DELETE CASCADE;

ALTER TABLE assistant_schedules
  DROP CONSTRAINT IF EXISTS fk_assistant_schedules_initial,
  ADD CONSTRAINT fk_assistant_schedules_initial
  FOREIGN KEY (assistant_initial)
  REFERENCES users(initial)
  ON DELETE CASCADE;

ALTER TABLE proctor_assignments
  DROP CONSTRAINT IF EXISTS unique_transaction_assistant,
  ADD CONSTRAINT unique_transaction_assistant
  UNIQUE (transaction_id, assistant_nim);

CREATE TABLE IF NOT EXISTS reports (
    id BIGSERIAL PRIMARY KEY,
    transaction_id BIGINT NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
    student_nim VARCHAR(50) NOT NULL,
    student_name VARCHAR(255) NOT NULL,
    offense_type VARCHAR(100) NOT NULL,
    description TEXT NOT NULL,
    evidence_paths TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);
