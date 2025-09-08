// app/api/admin/auth.js
import { cookies } from 'next/headers';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'your-secret-key-at-least-32-characters-long'
);

export async function isAdminAuthenticated(request) {
const cookieStore = await cookies();
const token = cookieStore.get('admin-session')?.value;  
  if (!token) {
    return false;
  }
  
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.isAdmin === true;
  } catch (error) {
    return false;
  }
}

// Helper function to return unauthorized response
export function unauthorizedResponse() {
  return new Response(
    JSON.stringify({ error: 'Unauthorized' }), 
    { 
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    }
  );
}