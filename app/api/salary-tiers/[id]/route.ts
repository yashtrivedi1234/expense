import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { from_month_index, monthly_salary, notes = '' } = await req.json();
  await sql`UPDATE salary_tiers SET from_month_index=${from_month_index}, monthly_salary=${monthly_salary}, notes=${notes} WHERE id=${parseInt(id)}`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await sql`DELETE FROM salary_tiers WHERE id=${parseInt(id)}`;
  return NextResponse.json({ ok: true });
}
