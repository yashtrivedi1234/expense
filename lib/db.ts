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

  // migrate: fix mPocket typo → mPokket
  await sql`UPDATE loans SET name = 'mPokket (Dec)', lender = 'mPokket App' WHERE name = 'mPocket (Dec)'`;
  await sql`UPDATE loans SET name = 'mPokket',       lender = 'mPokket App' WHERE name = 'mPocket'`;

  // Seed app loans by name — INSERT each one only if not already present
  // Month 2=Dec-26, 3=Jan-27, 4=Feb-27, 5=Mar-27, 6=Apr-27, 7=May-27
  const loanSeeds = [
    { name: 'True Balance',        lender: 'True Balance App', principal: 2165, annual_rate: 0, tenure_months: 5, start_month_index: 2, fixed_emi: 433  },
    { name: 'True Balance (last)', lender: 'True Balance App', principal: 427,  annual_rate: 0, tenure_months: 1, start_month_index: 7, fixed_emi: 427  },
    { name: 'Branch',              lender: 'Branch App',       principal: 1680, annual_rate: 0, tenure_months: 6, start_month_index: 2, fixed_emi: 280  },
    { name: 'mPokket (Dec)',        lender: 'mPokket App',      principal: 1718, annual_rate: 0, tenure_months: 1, start_month_index: 2, fixed_emi: 1718 },
    { name: 'mPokket',             lender: 'mPokket App',      principal: 2400, annual_rate: 0, tenure_months: 5, start_month_index: 3, fixed_emi: 480  },
  ];
  for (const l of loanSeeds) {
    await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
              SELECT ${l.name}, ${l.lender}, ${l.principal}, ${l.annual_rate}, ${l.tenure_months}, ${l.start_month_index}, ${l.fixed_emi}
              WHERE NOT EXISTS (SELECT 1 FROM loans WHERE name = ${l.name} AND start_month_index = ${l.start_month_index})`;
  }
}
