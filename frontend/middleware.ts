import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Helper to decode JWT (simple base64 decode, not verification)
function parseToken(token: string | undefined): { role?: string; company_id?: string } | null {
  if (!token) return null
  
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString())
    return {
      role: payload.role,
      company_id: payload.company_id
    }
  } catch {
    return null
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  console.log('[Middleware] Checking path:', pathname)

  const landingRoutes = [
    '/landing',
    '/signup',
    '/login',
    '/privacy',
    '/terms',
    '/cookie-policy',
    '/security',
  ]
  
  const isLandingRoute = landingRoutes.some(route => pathname.startsWith(route))
  
  if (
    isLandingRoute ||
    pathname === '/' ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/unauthorized')
  ) {
    console.log('[Middleware] Public route, allowing access:', pathname)
    return NextResponse.next()
  }
  
  
  const token = request.cookies.get('token')?.value
  
  // If no token, redirect to login
  if (!token) {
    console.log('[Middleware] No token found for protected route:', pathname, '- redirecting to login')
    return NextResponse.redirect(new URL('/login', request.url))
  }
  
  // Parse token to get role
  const claims = parseToken(token)
  
  if (!claims || !claims.role) {
    console.log('[Middleware] Invalid token claims, redirecting to login')
    return NextResponse.redirect(new URL('/login', request.url))
  }
  
  const { role } = claims
  console.log(`[Middleware] User role: ${role}, accessing: ${pathname}`)
  
  // Role-based route protection
  if (pathname.startsWith('/admin')) {
    if (role !== 'admin') {
      console.log(`[Middleware] Access denied: ${role} trying to access /admin`)
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }
  
  if (pathname.startsWith('/company')) {
    if (role !== 'company_admin') {
      console.log(`[Middleware] Access denied: ${role} trying to access /company`)
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }
  
  if (pathname.startsWith('/dispatch')) {
    if (role !== 'dispatcher') {
      console.log(`[Middleware] Access denied: ${role} trying to access /dispatch`)
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }
  
  if (pathname.startsWith('/warehouse')) {
    if (role !== 'warehouse_manager') {
      console.log(`[Middleware] Access denied: ${role} trying to access /warehouse`)
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }
  
  if (pathname.startsWith('/manager')) {
    // Legacy route - allow 'manager' role OR redirect new roles
    if (role === 'manager') {
      // Allow access for backward compatibility
      console.log('[Middleware] Legacy manager role accessing /manager')
      return NextResponse.next()
    } else if (role === 'company_admin') {
      console.log('[Middleware] Redirecting company_admin from /manager to /company')
      return NextResponse.redirect(new URL('/company', request.url))
    } else if (role === 'dispatcher') {
      console.log('[Middleware] Redirecting dispatcher from /manager to /dispatch')
      return NextResponse.redirect(new URL('/dispatch', request.url))
    } else if (role === 'warehouse_manager') {
      console.log('[Middleware] Redirecting warehouse_manager from /manager to /warehouse')
      return NextResponse.redirect(new URL('/warehouse', request.url))
    } else {
      console.log(`[Middleware] Access denied: ${role} trying to access /manager`)
      return NextResponse.redirect(new URL('/unauthorized', request.url))
    }
  }
  
  console.log(`[Middleware] Access granted: ${role} accessing ${pathname}`)
  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     * - static assets (images, fonts, etc.)
     */
    '/((?!_next/static|_next/image|_next/webpack-hmr|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2|ttf|eot|otf)$).*)',
  ],
}
