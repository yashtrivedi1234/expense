import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const { from_month_index, monthly_salary, notes = '' } = await req.json();
  await sql`INSERT INTO salary_tiers (from_month_index, monthly_salary, notes) VALUES (${from_month_index}, ${monthly_salary}, ${notes})`;
  return NextResponse.json({ ok: true });
}
