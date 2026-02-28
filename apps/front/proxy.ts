import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js proxy for server-side route protection.
 *
 * This proxy enforces authentication at the edge before pages are rendered,
 * preventing unauthorized access to protected routes at the server level.
 *
 * Protected routes require the auth_token cookie to be present.
 * Unauthenticated requests to protected routes are redirected to /login.
 */
export function proxy(request: NextRequest) {
	const { pathname } = request.nextUrl;
	const authToken = request.cookies.get('auth_token');

	// Define protected route patterns
	// These routes require authentication
	const protectedRoutes = [
		'/dashboard',
		// Add more protected routes here as needed
	];

	// Check if the current path is a protected route
	const isProtectedRoute = protectedRoutes.some((route) => pathname.startsWith(route));

	// If accessing a protected route without auth token, redirect to login
	if (isProtectedRoute && !authToken) {
		const loginUrl = new URL('/login', request.url);
		// Preserve the intended destination for redirect after login
		loginUrl.searchParams.set('redirect', pathname);
		return NextResponse.redirect(loginUrl);
	}

	// If accessing auth routes (login/signup) with valid token, redirect to dashboard
	const isAuthRoute =
		pathname.startsWith('/login') ||
		pathname.startsWith('/signup') ||
		pathname.startsWith('/forgot-password') ||
		pathname.startsWith('/reset-password');

	if (isAuthRoute && authToken) {
		return NextResponse.redirect(new URL('/dashboard', request.url));
	}

	// Allow the request to proceed
	return NextResponse.next();
}

/**
 * Configure which routes the proxy should run on.
 *
 * We match:
 * - All routes under /dashboard (protected)
 * - Auth routes (login, signup, etc.) to handle redirects when already logged in
 *
 * We exclude:
 * - API routes (/api/*)
 * - Static files (_next/static/*)
 * - Image optimization files (_next/image/*)
 * - Favicon and other static assets
 */
export const config = {
	matcher: [
		/*
		 * Match all request paths except for the ones starting with:
		 * - api (API routes)
		 * - _next/static (static files)
		 * - _next/image (image optimization files)
		 * - favicon.ico (favicon file)
		 * - public files (images, etc.)
		 */
		'/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
	],
};
