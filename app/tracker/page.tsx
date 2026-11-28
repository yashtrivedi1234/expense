import { initDB, sql } from '@/lib/db';
import { computeAllMonths } from '@/lib/calc';
import type { SalaryTier, MonthEntry, Loan } from '@/lib/calc';
import TrackerClient from '@/components/TrackerClient';

export const dynamic = 'force-dynamic';

export default async function TrackerPage() {
  await initDB();
  const [tiers, entries, loans] = await Promise.all([
    sql`SELECT * FROM salary_tiers ORDER BY from_month_index`,
    sql`SELECT * FROM monthly_entries ORDER BY month_index`,
    sql`SELECT * FROM loans ORDER BY id`,
  ]);
  const months = computeAllMonths(tiers as SalaryTier[], entries as MonthEntry[], loans as Loan[]);
  return <TrackerClient months={months} />;
}
