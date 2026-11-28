import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  const monthIndex = parseInt(month);
  if (isNaN(monthIndex) || monthIndex < 1 || monthIndex > 18) {
    return NextResponse.json({ error: 'Invalid month' }, { status: 400 });
  }
  const body = await req.json();
  const {
    other_income = 0, actual_debt_paid = 0, rent = 0, food = 0,
    electricity = 0, mobile = 0, other_expense = 0, actual_ef = 0, actual_savings = 0,
  } = body;

  await sql`
    INSERT INTO monthly_entries (month_index, other_income, actual_debt_paid, rent, food, electricity, mobile, other_expense, actual_ef, actual_savings)
    VALUES (${monthIndex}, ${other_income}, ${actual_debt_paid}, ${rent}, ${food}, ${electricity}, ${mobile}, ${other_expense}, ${actual_ef}, ${actual_savings})
    ON CONFLICT (month_index) DO UPDATE SET
      other_income = EXCLUDED.other_income,
      actual_debt_paid = EXCLUDED.actual_debt_paid,
      rent = EXCLUDED.rent,
      food = EXCLUDED.food,
      electricity = EXCLUDED.electricity,
      mobile = EXCLUDED.mobile,
      other_expense = EXCLUDED.other_expense,
      actual_ef = EXCLUDED.actual_ef,
      actual_savings = EXCLUDED.actual_savings,
      updated_at = NOW()
  `;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  await sql`DELETE FROM monthly_entries WHERE month_index = ${parseInt(month)}`;
  return NextResponse.json({ ok: true });
}
