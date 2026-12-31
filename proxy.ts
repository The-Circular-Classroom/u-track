import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { isValidRole, requireRole, type UserRole } from '@/lib/auth/roles'

const PUBLIC_PATHS = [
  '/auth/login',
  '/auth/signup',
  '/auth/forgot-password',
  '/auth/forget-password',
  '/auth/reset-password',
  '/auth/set-new-password',
  '/deeplink',
  '/api/health',
  '/api/auth/login',
  '/api/auth/logout',
  '/api/auth/register',
  '/api/auth/reset-password',
  '/api/auth/callback',
  '/api/auth/signup',
  '/api/auth/forgot-password',
  '/api/auth/set-new-password',
  '/api/collection/overall-donations',
  '/api/collection/overall-donations-by-category',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json',
  '/manifest.webmanifest',
]

function getDefaultRouteForRole(role: string): string {
  switch (role) {
    case 'Admin':
      return '/analytics/overview'
    case 'SchoolStaff':
      return '/analytics/school'
    case 'PsgVolunteer':
      return '/donation-drives'
    default:
      return '/settings'
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Allow public paths without authentication
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Create response and supabase client with cookie handling
  let response = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options: CookieOptions }[]) => {
          // Update cookies on the request for downstream
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          // Recreate response with updated request cookies
          response = NextResponse.next({ request })
          // Set cookies on the response for the browser
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Validate JWT by calling getUser() which verifies the token server-side
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    // For API requests, return 401 JSON response
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    // For page requests, redirect to login
    return NextResponse.redirect(new URL('/auth/login', request.url))
  }

  // Enforcement check: user must change temporary password before accessing protected routes
  const forcePasswordChange = user.app_metadata?.force_password_change === true
  if (forcePasswordChange) {
    const ALLOWED_FORCE_CHANGE_PATHS = [
      '/auth/change-password',
      '/api/auth/set-new-password',
      '/api/auth/logout',
      '/api/auth/me',
      '/api/auth/session',
      '/api/auth/refresh',
      '/api/users/me',
    ]

    const isAllowed = ALLOWED_FORCE_CHANGE_PATHS.some((p) => pathname.startsWith(p))
    if (!isAllowed) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json(
          { error: 'password_change_required', message: 'You must change your temporary password' },
          { status: 403 }
        )
      }
      return NextResponse.redirect(new URL('/auth/change-password', request.url))
    }
  }

  // Resolve authorization only from the canonical database user record.
  let role = 'Parent'
  let dbUser: {
    id: number
    role: string
    school_id: number | null
    is_active: boolean
    email: string
    first_name: string | null
    last_name: string | null
    full_name: string | null
  } | null = null
  try {
    const { createClient } = await import('@supabase/supabase-js')
    const adminClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SECRET_KEY!,
      { auth: { persistSession: false } }
    )
    const { data, error: dbError } = await adminClient
      .from('users')
      .select('id, role, school_id, is_active, email, first_name, last_name, full_name')
      .eq('supabase_auth_id', user.id)
      .maybeSingle()

    if (dbError) {
      console.error('[proxy] Role lookup failed:', JSON.stringify({
        userId: user.id,
        error: dbError.message,
        code: dbError.code,
        details: dbError.details,
        hint: dbError.hint,
      }))
      return new NextResponse('Authorization service unavailable', { status: 503 })
    }

    dbUser = data
  } catch (err) {
    console.error('[proxy] Role lookup exception:', err instanceof Error ? err.message : String(err))
    return new NextResponse('Authorization service unavailable', { status: 503 })
  }

  if (!dbUser || !dbUser.is_active) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json(
        { error: 'forbidden', message: 'An active user account is required' },
        { status: 403 }
      )
    }
    return NextResponse.redirect(new URL('/auth/login', request.url))
  }

  const roleMap: Record<string, UserRole> = {
    admin: 'Admin',
    school_staff: 'SchoolStaff',
    parent: 'Parent',
    psg_volunteer: 'PsgVolunteer',
  }
  const databaseRole = roleMap[dbUser.role] ?? dbUser.role
  if (!isValidRole(databaseRole)) {
    console.error('[proxy] Unsupported database role:', dbUser.role)
    return new NextResponse('Authorization role is invalid', { status: 403 })
  }
  role = databaseRole

  // Page-level Role Authorization (RBAC)
  if (!pathname.startsWith('/api/')) {
    let minRoleForPage: UserRole | null = null

    if (pathname.startsWith('/users') || pathname.startsWith('/file-approval')) {
      minRoleForPage = 'Admin'
    } else if (
      pathname.startsWith('/configuration') ||
      pathname.startsWith('/analytics')
    ) {
      minRoleForPage = 'SchoolStaff'
    } else if (
      pathname.startsWith('/inventory') ||
      pathname.startsWith('/donation-drives') ||
      pathname.startsWith('/update-item-condition')
    ) {
      minRoleForPage = 'PsgVolunteer'
    }

    if (minRoleForPage && !requireRole(role, minRoleForPage)) {
      const defaultRoute = getDefaultRouteForRole(role)
      return NextResponse.redirect(new URL(defaultRoute, request.url))
    }
  }

  // Attach user info to forwarded request headers for downstream route handlers
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-user-id', user.id)
  requestHeaders.set('x-user-role', role)
  requestHeaders.set('x-user-db-id', String(dbUser.id))
  requestHeaders.set('x-user-school-id', dbUser.school_id ? String(dbUser.school_id) : '')
  requestHeaders.set('x-user-email', dbUser.email)
  requestHeaders.set(
    'x-user-name',
    dbUser.full_name || [dbUser.first_name, dbUser.last_name].filter(Boolean).join(' ')
  )
  requestHeaders.set('x-user-active', 'true')
  requestHeaders.set('x-user-force-password-change', String(forcePasswordChange))

  const nextResponse = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  })

  // Preserve any cookies set by Supabase during session validation/refresh
  response.cookies.getAll().forEach((cookie) => {
    nextResponse.cookies.set(cookie)
  })

  return nextResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - robots.txt, sitemap.xml, manifest.json, manifest.webmanifest (metadata routes)
     * - Static assets (svg, png, jpg, jpeg, gif, webp)
     */
    '/((?!_next/static|_next/image|favicon.ico|robots\\.txt|sitemap\\.xml|manifest\\.json|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

