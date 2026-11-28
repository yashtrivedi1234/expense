import { initDB, sql } from '@/lib/db';
import type { SalaryTier, Loan } from '@/lib/calc';
import ConfigClient from '@/components/ConfigClient';

export const dynamic = 'force-dynamic';

export default async function ConfigPage() {
  await initDB();
  const [tiers, loans] = await Promise.all([
    sql`SELECT * FROM salary_tiers ORDER BY from_month_index`,
    sql`SELECT * FROM loans ORDER BY id`,
  ]);
  return <ConfigClient tiers={tiers as SalaryTier[]} loans={loans as Loan[]} />;
}
