import type { NextRequest } from 'next/server'
import { isValidRole, type UserRole } from '@/lib/auth/roles'

export interface RequestActor {
  authUserId: string
  databaseUserId: number | null
  role: UserRole
  schoolId: number | null
  email: string | null
  name: string | null
}

function positiveIntegerHeader(request: NextRequest, name: string): number | null {
  const value = request.headers.get(name)
  if (!value || !/^[1-9]\d*$/.test(value)) return null
  const parsed = Number(value)
  return Number.isSafeInteger(parsed) ? parsed : null
}

export function getRequestActor(request: NextRequest): RequestActor | null {
  const authUserId = request.headers.get('x-user-id')
  const role = request.headers.get('x-user-role')
  if (!authUserId || !role || !isValidRole(role)) return null
  if (request.headers.get('x-user-active') === 'false') return null

  return {
    authUserId,
    databaseUserId: positiveIntegerHeader(request, 'x-user-db-id'),
    role,
    schoolId: positiveIntegerHeader(request, 'x-user-school-id'),
    email: request.headers.get('x-user-email'),
    name: request.headers.get('x-user-name'),
  }
}

export function canAccessSchool(actor: RequestActor, schoolId: number): boolean {
  return actor.role === 'Admin' || actor.schoolId === schoolId
}

export function requestedSchoolScope(
  actor: RequestActor,
  requestedSchoolId: number | undefined
): { allowed: true; schoolId: number | undefined } | { allowed: false } {
  if (actor.role === 'Admin') {
    return { allowed: true, schoolId: requestedSchoolId }
  }

  if (!actor.schoolId || (requestedSchoolId !== undefined && requestedSchoolId !== actor.schoolId)) {
    return { allowed: false }
  }

  return { allowed: true, schoolId: actor.schoolId }
}
