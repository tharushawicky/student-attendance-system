import { NextRequest, NextResponse } from 'next/server'
import { withTeacherAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  const user = (req as any).user

  try {
    let students

    if (user.role === 'ADMIN') {
      // Admin can see all students
      students = await prisma.student.findMany({
        include: {
          user: {
            select: {
              email: true
            }
          },
          enrollments: {
            where: { isActive: true },
            include: {
              course: {
                select: {
                  id: true,
                  name: true,
                  code: true
                }
              }
            }
          }
        },
        orderBy: { firstName: 'asc' }
      })
    } else {
      // Teacher can only see students enrolled in their courses
      students = await prisma.student.findMany({
        where: {
          enrollments: {
            some: {
              isActive: true,
              course: {
                teacher: {
                  userId: user.id
                }
              }
            }
          }
        },
        include: {
          user: {
            select: {
              email: true
            }
          },
          enrollments: {
            where: { 
              isActive: true,
              course: {
                teacher: {
                  userId: user.id
                }
              }
            },
            include: {
              course: {
                select: {
                  id: true,
                  name: true,
                  code: true
                }
              }
            }
          }
        },
        orderBy: { firstName: 'asc' }
      })
    }

    return NextResponse.json({
      success: true,
      students: students.map(student => ({
        id: student.id,
        studentId: student.studentId,
        firstName: student.firstName,
        lastName: student.lastName,
        email: student.user.email,
        phone: student.phone,
        isActive: student.isActive,
        enrollments: student.enrollments.map(enrollment => ({
          course: enrollment.course
        }))
      }))
    })
  } catch (error) {
    console.error('Error fetching students:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withTeacherAuth(handler)
