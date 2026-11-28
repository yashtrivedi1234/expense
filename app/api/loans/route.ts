import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const { name, lender = '', principal, annual_rate = 0, tenure_months, start_month_index, fixed_emi = null } = await req.json();
  await sql`INSERT INTO loans (name, lender, principal, annual_rate, tenure_months, start_month_index, fixed_emi)
    VALUES (${name}, ${lender}, ${principal}, ${annual_rate}, ${tenure_months}, ${start_month_index}, ${fixed_emi})`;
  return NextResponse.json({ ok: true });
}
