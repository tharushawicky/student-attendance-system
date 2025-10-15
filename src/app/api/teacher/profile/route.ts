import { NextRequest, NextResponse } from 'next/server'
import { withTeacherAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  const user = (req as any).user

  try {
    if (req.method === 'GET') {
      // Get teacher profile
      const teacher = await prisma.teacher.findUnique({
        where: { userId: user.id },
        include: {
          user: {
            select: {
              email: true
            }
          },
          courses: {
            where: { isActive: true },
            include: {
              _count: {
                select: {
                  enrollments: {
                    where: { isActive: true }
                  }
                }
              }
            }
          }
        }
      })

      if (!teacher) {
        return NextResponse.json(
          { error: 'Teacher profile not found' },
          { status: 404 }
        )
      }

      return NextResponse.json({
        success: true,
        profile: {
          id: teacher.id,
          firstName: teacher.firstName,
          lastName: teacher.lastName,
          email: teacher.user.email,
          phone: teacher.phone,
          specialization: teacher.specialization,
          experience: teacher.experience,
          qualifications: teacher.qualifications,
          courses: teacher.courses.map(course => ({
            id: course.id,
            name: course.name,
            code: course.code,
            studentCount: course._count.enrollments
          }))
        }
      })
    }

    if (req.method === 'PUT') {
      // Update teacher profile
      const { firstName, lastName, phone, specialization, experience, qualifications } = await req.json()

      const teacher = await prisma.teacher.findUnique({
        where: { userId: user.id }
      })

      if (!teacher) {
        return NextResponse.json(
          { error: 'Teacher profile not found' },
          { status: 404 }
        )
      }

      const updatedTeacher = await prisma.teacher.update({
        where: { id: teacher.id },
        data: {
          firstName,
          lastName,
          phone,
          specialization,
          experience,
          qualifications
        },
        include: {
          user: {
            select: {
              email: true
            }
          },
          courses: {
            where: { isActive: true },
            include: {
              _count: {
                select: {
                  enrollments: {
                    where: { isActive: true }
                  }
                }
              }
            }
          }
        }
      })

      return NextResponse.json({
        success: true,
        profile: {
          id: updatedTeacher.id,
          firstName: updatedTeacher.firstName,
          lastName: updatedTeacher.lastName,
          email: updatedTeacher.user.email,
          phone: updatedTeacher.phone,
          specialization: updatedTeacher.specialization,
          experience: updatedTeacher.experience,
          qualifications: updatedTeacher.qualifications,
          courses: updatedTeacher.courses.map(course => ({
            id: course.id,
            name: course.name,
            code: course.code,
            studentCount: course._count.enrollments
          }))
        }
      })
    }

    return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
  } catch (error) {
    console.error('Error handling teacher profile:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withTeacherAuth(handler)
export const PUT = withTeacherAuth(handler)
