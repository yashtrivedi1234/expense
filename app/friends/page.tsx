import { initDB, sql } from '@/lib/db';
import type { FriendDue } from '@/lib/calc';
import FriendsClient from '@/components/FriendsClient';

export const dynamic = 'force-dynamic';

export default async function FriendsPage() {
  await initDB();
  const friends = await sql`SELECT * FROM friends_dues ORDER BY created_at DESC`;
  return <FriendsClient friends={friends as FriendDue[]} />;
}
