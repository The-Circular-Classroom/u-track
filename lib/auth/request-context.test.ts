import { describe, expect, it } from 'vitest'
import { NextRequest } from 'next/server'
import { canAccessSchool, getRequestActor, requestedSchoolScope } from './request-context'

function request(headers: Record<string, string>) {
  return new NextRequest('http://localhost/api/test', { headers })
}

describe('request authorization context', () => {
  it('rejects requests without trusted identity and role headers', () => {
    expect(getRequestActor(request({}))).toBeNull()
    expect(getRequestActor(request({ 'x-user-id': 'auth-id', 'x-user-role': 'SuperAdmin' }))).toBeNull()
    expect(getRequestActor(request({
      'x-user-id': 'auth-id',
      'x-user-role': 'Admin',
      'x-user-active': 'false',
    }))).toBeNull()
  })

  it('limits non-admins to their assigned school and permits Admin scope', () => {
    const schoolActor = getRequestActor(request({
      'x-user-id': 'auth-id',
      'x-user-role': 'SchoolStaff',
      'x-user-school-id': '12',
    }))!
    const admin = getRequestActor(request({
      'x-user-id': 'admin-id',
      'x-user-role': 'Admin',
    }))!

    expect(canAccessSchool(schoolActor, 12)).toBe(true)
    expect(canAccessSchool(schoolActor, 13)).toBe(false)
    expect(requestedSchoolScope(schoolActor, undefined)).toEqual({ allowed: true, schoolId: 12 })
    expect(requestedSchoolScope(schoolActor, 13)).toEqual({ allowed: false })
    expect(requestedSchoolScope(admin, undefined)).toEqual({ allowed: true, schoolId: undefined })
    expect(requestedSchoolScope(admin, 13)).toEqual({ allowed: true, schoolId: 13 })
  })

  it('ignores malformed numeric actor headers', () => {
    const actor = getRequestActor(request({
      'x-user-id': 'auth-id',
      'x-user-role': 'PsgVolunteer',
      'x-user-db-id': '0',
      'x-user-school-id': '12x',
    }))!

    expect(actor.databaseUserId).toBeNull()
    expect(actor.schoolId).toBeNull()
    expect(requestedSchoolScope(actor, undefined)).toEqual({ allowed: false })
  })
})
