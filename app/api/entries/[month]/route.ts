import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';
import { ELECTRICITY_RATE_PER_UNIT, MONTHS } from '@/lib/calc';

function normalizeUnits(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.max(0, Math.round(parsed)) : 0;
}

export async function PUT(req: Request, { params }: { params: Promise<{ month: string }> }) {
  const { month } = await params;
  const monthIndex = parseInt(month);
  if (isNaN(monthIndex) || monthIndex < 1 || monthIndex > MONTHS) {
    return NextResponse.json({ error: 'Invalid month' }, { status: 400 });
  }
  const body = await req.json();
  const {
    other_income = 0, actual_debt_paid = 0, rent = 0, deferred_rent = null, food = 0,
    electricity: legacyElectricity = 0, electricity_units: rawElectricityUnits,
    deferred_electricity: legacyDeferredElectricity = 0, deferred_electricity_units: rawDeferredElectricityUnits,
    mobile = 0, other_expense = 0, actual_ef = 0, actual_savings = 0,
  } = body;
  const electricityUnits = normalizeUnits(rawElectricityUnits);
  const deferredElectricityUnits = normalizeUnits(rawDeferredElectricityUnits);
  const electricity = electricityUnits === null ? legacyElectricity : electricityUnits * ELECTRICITY_RATE_PER_UNIT;
  const deferredElectricity = deferredElectricityUnits === null
    ? legacyDeferredElectricity
    : deferredElectricityUnits * ELECTRICITY_RATE_PER_UNIT;

  await sql`
    INSERT INTO monthly_entries (month_index, other_income, actual_debt_paid, rent, deferred_rent, food, electricity, electricity_units, deferred_electricity, deferred_electricity_units, mobile, other_expense, actual_ef, actual_savings)
    VALUES (${monthIndex}, ${other_income}, ${actual_debt_paid}, ${rent}, ${deferred_rent}, ${food}, ${electricity}, ${electricityUnits}, ${deferredElectricity}, ${deferredElectricityUnits}, ${mobile}, ${other_expense}, ${actual_ef}, ${actual_savings})
    ON CONFLICT (month_index) DO UPDATE SET
      other_income = EXCLUDED.other_income,
      actual_debt_paid = EXCLUDED.actual_debt_paid,
      rent = EXCLUDED.rent,
      deferred_rent = EXCLUDED.deferred_rent,
      food = EXCLUDED.food,
      electricity = EXCLUDED.electricity,
      electricity_units = EXCLUDED.electricity_units,
      deferred_electricity = EXCLUDED.deferred_electricity,
      deferred_electricity_units = EXCLUDED.deferred_electricity_units,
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
