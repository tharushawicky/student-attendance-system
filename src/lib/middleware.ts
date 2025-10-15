import { NextRequest, NextResponse } from 'next/server'
import { verifyToken } from './auth'

export function withAuth(handler: Function, allowedRoles: string[] = []) {
  return async (req: NextRequest, ...args: any[]) => {
    try {
      const token = req.headers.get('authorization')?.replace('Bearer ', '')
      
      if (!token) {
        return NextResponse.json({ error: 'No token provided' }, { status: 401 })
      }

      const user = verifyToken(token)
      
      if (!user) {
        return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        return NextResponse.json({ error: 'Insufficient permissions' }, { status: 403 })
      }
      
      // Add user to request object
      ;(req as any).user = user
      
      return handler(req, ...args)
    } catch (error) {
      console.error('Middleware - Authentication failed:', error)
      return NextResponse.json({ error: 'Authentication failed' }, { status: 401 })
    }
  }
}

export function withAdminAuth(handler: Function) {
  return withAuth(handler, ['ADMIN'])
}

export function withTeacherAuth(handler: Function) {
  return withAuth(handler, ['ADMIN', 'TEACHER'])
}

export function withStudentAuth(handler: Function) {
  return withAuth(handler, ['ADMIN', 'TEACHER', 'STUDENT'])
}
