import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const { type, name, amount, notes = '', reason, transaction_date } = await req.json();
  const date = transaction_date || new Date().toISOString().split('T')[0];
  await sql`INSERT INTO friends_dues (type, name, amount, amount_returned, notes, reason, transaction_date)
    VALUES (${type}, ${name}, ${amount}, 0, ${notes}, ${reason}, ${date})`;
  return NextResponse.json({ ok: true });
}
