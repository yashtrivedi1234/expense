import { neon } from '@neondatabase/serverless';

export const sql = neon(process.env.DATABASE_URL!);

export async function initDB() {
  await sql`
    CREATE TABLE IF NOT EXISTS salary_tiers (
      id SERIAL PRIMARY KEY,
      from_month_index INT NOT NULL CHECK (from_month_index BETWEEN 1 AND 30),
      monthly_salary INT NOT NULL,
      notes TEXT DEFAULT ''
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS monthly_entries (
      id SERIAL PRIMARY KEY,
      month_index INT UNIQUE NOT NULL CHECK (month_index BETWEEN 1 AND 30),
      other_income INT DEFAULT 0,
      actual_debt_paid INT DEFAULT 0,
      rent INT DEFAULT 0,
      food INT DEFAULT 0,
      electricity INT DEFAULT 0,
      mobile INT DEFAULT 0,
      other_expense INT DEFAULT 0,
      actual_ef INT DEFAULT 0,
      actual_savings INT DEFAULT 0,
      updated_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS loans (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      lender TEXT DEFAULT '',
      principal INT NOT NULL,
      annual_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
      tenure_months INT NOT NULL,
      start_month_index INT NOT NULL CHECK (start_month_index BETWEEN 1 AND 30)
    )
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS friends_dues (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL CHECK (type IN ('gave','owe')),
      name TEXT NOT NULL,
      amount INT NOT NULL DEFAULT 0,
      amount_returned INT DEFAULT 0,
      notes TEXT DEFAULT '',
      reason TEXT DEFAULT '',
      transaction_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    )
  `;
  // migrate: add fixed_emi override to loans (app loans with known monthly amounts)
  await sql`ALTER TABLE loans ADD COLUMN IF NOT EXISTS fixed_emi INT DEFAULT NULL`;

  // migrate: add reason + transaction_date if missing
  await sql`ALTER TABLE friends_dues ADD COLUMN IF NOT EXISTS reason TEXT DEFAULT ''`;
  await sql`ALTER TABLE friends_dues ADD COLUMN IF NOT EXISTS transaction_date DATE DEFAULT CURRENT_DATE`;
  // add notes to monthly_entries for expense descriptions
  await sql`ALTER TABLE monthly_entries ADD COLUMN IF NOT EXISTS other_expense_notes TEXT DEFAULT ''`;

  // migrate: extend CHECK constraints from 18 → 30 months (atomic DO blocks prevent race on concurrent cold starts)
  await sql`DO $$ BEGIN ALTER TABLE salary_tiers    DROP CONSTRAINT IF EXISTS salary_tiers_from_month_index_check;    ALTER TABLE salary_tiers    ADD CONSTRAINT salary_tiers_from_month_index_check    CHECK (from_month_index BETWEEN 1 AND 30);    EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
  await sql`DO $$ BEGIN ALTER TABLE monthly_entries DROP CONSTRAINT IF EXISTS monthly_entries_month_index_check;      ALTER TABLE monthly_entries ADD CONSTRAINT monthly_entries_month_index_check      CHECK (month_index BETWEEN 1 AND 30);           EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
  await sql`DO $$ BEGIN ALTER TABLE loans           DROP CONSTRAINT IF EXISTS loans_start_month_index_check;          ALTER TABLE loans           ADD CONSTRAINT loans_start_month_index_check           CHECK (start_month_index BETWEEN 1 AND 30);    EXCEPTION WHEN duplicate_object THEN NULL; END $$`;

  const existing = await sql`SELECT COUNT(*)::int AS count FROM salary_tiers`;
  if (existing[0].count === 0) {
    await sql`INSERT INTO salary_tiers (from_month_index, monthly_salary, notes) VALUES (1, 16000, 'Current salary')`;
  } else {
    // migrate old default if still set to 55000
    await sql`UPDATE salary_tiers SET monthly_salary = 16000, notes = 'Current salary' WHERE monthly_salary = 55000 AND from_month_index = 1`;
  }

  // Seed app loans if none exist yet
  // Month 2=Dec-26, 3=Jan-27, 4=Feb-27, 5=Mar-27, 6=Apr-27, 7=May-27
  const existingLoans = await sql`SELECT COUNT(*)::int AS count FROM loans`;
  if (existingLoans[0].count === 0) {
    // True Balance: ₹433 × 5 (Dec-26 → Apr-27)
    await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
              VALUES ('True Balance', 'True Balance App', 2165, 0, 5, 2, 433)`;
    // True Balance last EMI: ₹427 (May-27)
    await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
              VALUES ('True Balance (last)', 'True Balance App', 427, 0, 1, 7, 427)`;
    // Branch: ₹280 × 6 (Dec-26 → May-27)
    await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
              VALUES ('Branch', 'Branch App', 1680, 0, 6, 2, 280)`;
    // mPocket first EMI: ₹1718 (Dec-26)
    await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
              VALUES ('mPocket (Dec)', 'mPocket App', 1718, 0, 1, 2, 1718)`;
    // mPocket: ₹480 × 5 (Jan-27 → May-27)
    await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
              VALUES ('mPocket', 'mPocket App', 2400, 0, 5, 3, 480)`;
  }
}
