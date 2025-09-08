// app/api/admin/auth/logout/route.js
import { deleteSession } from '@/lib/session';

export async function POST() {
  await deleteSession();
  return Response.json({ success: true });
}