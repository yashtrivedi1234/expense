import { initDB, sql } from '@/lib/db';
import { computeAllMonths, DAD_TOTAL, DI_TOTAL, MONTHS } from '@/lib/calc';
import type { SalaryTier, MonthEntry, Loan } from '@/lib/calc';
import DashboardClient from '@/components/DashboardClient';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  await initDB();
  const [tiers, entries, loans] = await Promise.all([
    sql`SELECT * FROM salary_tiers ORDER BY from_month_index`,
    sql`SELECT * FROM monthly_entries ORDER BY month_index`,
    sql`SELECT * FROM loans ORDER BY id`,
  ]);
  const months = computeAllMonths(tiers as SalaryTier[], entries as MonthEntry[], loans as Loan[]);
  const totalDebt = DAD_TOTAL + DI_TOTAL;
  const totalPaid = months.filter(m => m.hasEntry).reduce((s, m) => s + m.actualDebtPaid, 0);
  const pct = Math.round((totalPaid / totalDebt) * 100);
  const monthsWithEntry = months.filter(m => m.hasEntry).length;
  const currentMonth = Math.min(monthsWithEntry + 1, MONTHS);
  return <DashboardClient months={months} initialMonth={currentMonth} totalPaid={totalPaid} pct={pct} />;
}
