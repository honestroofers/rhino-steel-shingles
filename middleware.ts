import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const secret = new TextEncoder().encode(
  process.env.SESSION_SECRET || 'your-secret-key-at-least-32-characters-long'
);

async function verifyAuth(request: NextRequest) {
  const token = request.cookies.get('admin-session')?.value;
  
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

export async function middleware(request: NextRequest) {
  // Log every request
  console.log('MIDDLEWARE EXECUTING FOR:', request.nextUrl.pathname);
  
  // Test: redirect /test to home
  if (request.nextUrl.pathname === '/test') {
    return NextResponse.redirect(new URL('/', request.url));
  }
  
  // Protect admin routes
  if (request.nextUrl.pathname.startsWith('/admin')) {
    // Allow access to login page
    if (request.nextUrl.pathname === '/admin/login') {
      return NextResponse.next();
    }
    
    // Check if user is authenticated
    const isAuthenticated = await verifyAuth(request);
    
    if (!isAuthenticated) {
      console.log('REDIRECTING TO LOGIN - Not authenticated');
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: '/((?!api|_next/static|_next/image|favicon.ico).*)',
};