import { NextRequest, NextResponse } from 'next/server'
import { withAdminAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest, { params }: { params: { id: string } }) {
  const teacherId = params.id

  if (req.method === 'GET') {
    try {
      const teacher = await prisma.teacher.findUnique({
        where: { id: teacherId },
        include: {
          user: {
            select: {
              email: true,
              isActive: true
            }
          },
          courses: {
            select: {
              name: true,
              code: true
            }
          }
        }
      })

      if (!teacher) {
        return NextResponse.json(
          { error: 'Teacher not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        teacher: {
          id: teacher.id,
          firstName: teacher.firstName,
          lastName: teacher.lastName,
          email: teacher.user.email,
          phone: teacher.phone,
          isActive: teacher.isActive,
          createdAt: teacher.createdAt.toISOString(),
          courses: teacher.courses
        }
      })
    } catch (error) {
      console.error('Error fetching teacher:', error)
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  }

  if (req.method === 'PUT') {
    try {
      const body = await req.json()
      const { firstName, lastName, email, phone, isActive } = body

      // Validate required fields
      if (!firstName || !lastName || !email) {
        return NextResponse.json(
          { error: 'First name, last name, and email are required' },
          { status: 400 }
        )
      }

      // Check if teacher exists
      const existingTeacher = await prisma.teacher.findUnique({
        where: { id: teacherId },
        include: { user: true }
      })

      if (!existingTeacher) {
        return NextResponse.json(
          { error: 'Teacher not found' },
          { status: 404 }
        )
      }

      // Check if email is being changed and if it's already taken
      if (email !== existingTeacher.user.email) {
        const emailExists = await prisma.user.findUnique({
          where: { email }
        })

        if (emailExists) {
          return NextResponse.json(
            { error: 'Email already exists' },
            { status: 400 }
          )
        }
      }

      // Update teacher and user data
      const updatedTeacher = await prisma.teacher.update({
        where: { id: teacherId },
        data: {
          firstName,
          lastName,
          phone: phone || null,
          isActive,
          user: {
            update: {
              email,
              isActive
            }
          }
        },
        include: {
          user: {
            select: {
              email: true,
              isActive: true
            }
          },
          courses: {
            select: {
              name: true,
              code: true
            }
          }
        }
      })

      return NextResponse.json({
        success: true,
        teacher: {
          id: updatedTeacher.id,
          firstName: updatedTeacher.firstName,
          lastName: updatedTeacher.lastName,
          email: updatedTeacher.user.email,
          phone: updatedTeacher.phone,
          isActive: updatedTeacher.isActive,
          createdAt: updatedTeacher.createdAt.toISOString(),
          courses: updatedTeacher.courses
        }
      })
    } catch (error) {
      console.error('Error updating teacher:', error)
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  }

  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
}

export const GET = withAdminAuth(handler)
export const PUT = withAdminAuth(handler)
