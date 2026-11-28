import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { amount_returned } = await req.json();
  await sql`UPDATE friends_dues SET amount_returned=${amount_returned} WHERE id=${parseInt(id)}`;
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await sql`DELETE FROM friends_dues WHERE id=${parseInt(id)}`;
  return NextResponse.json({ ok: true });
}
