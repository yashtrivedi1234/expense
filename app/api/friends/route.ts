import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function POST(req: Request) {
  const { type, name, amount, notes = '' } = await req.json();
  await sql`INSERT INTO friends_dues (type, name, amount, amount_returned, notes) VALUES (${type}, ${name}, ${amount}, 0, ${notes})`;
  return NextResponse.json({ ok: true });
}
