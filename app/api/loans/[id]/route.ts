import { NextResponse } from 'next/server';
import { sql } from '@/lib/db';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await sql`DELETE FROM loans WHERE id=${parseInt(id)}`;
  return NextResponse.json({ ok: true });
}
