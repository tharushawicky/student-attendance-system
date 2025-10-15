import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  try {
    const user = (req as any).user

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 })
    }

    // Get counts based on user role
    let stats = {
      totalStudents: 0,
      totalTeachers: 0,
      totalCourses: 0,
      attendanceRate: 0
    }

    let recentActivity = []
    let upcomingClasses = []

    if (user.role === 'ADMIN') {
      // Admin can see all stats
      const [students, teachers, courses, attendanceRecords, adminUpcomingClasses] = await Promise.all([
        prisma.student.count(),
        prisma.teacher.count(),
        prisma.course.count(),
        prisma.attendance.findMany({
          take: 10,
          orderBy: { scannedAt: 'desc' },
          include: {
            student: {
              select: { firstName: true, lastName: true, studentId: true }
            },
            course: {
              select: { name: true, code: true }
            }
          }
        }),
        // Get upcoming classes
        prisma.classSchedule.findMany({
          where: {
            date: {
              gte: new Date()
            },
            isActive: true
          },
          include: {
            course: {
              select: {
                id: true,
                name: true,
                code: true
              }
            }
          },
          orderBy: {
            date: 'asc'
          },
          take: 10
        })
      ])

      stats = {
        totalStudents: students,
        totalTeachers: teachers,
        totalCourses: courses,
        attendanceRate: 85 // Mock attendance rate
      }

      recentActivity = attendanceRecords.map(record => ({
        id: record.id,
        description: `${record.student.firstName} ${record.student.lastName} marked ${record.status} in ${record.course.name}`,
        time: record.scannedAt.toLocaleDateString(),
        type: 'attendance'
      }))

      upcomingClasses = adminUpcomingClasses
    } else if (user.role === 'TEACHER') {
      // Teacher can see system-wide stats and their specific data
      const teacher = await prisma.teacher.findUnique({
        where: { userId: user.id }
      })

      if (teacher) {
        // Get system-wide statistics (same as admin)
        const [totalStudents, totalTeachers, totalCourses, teacherCourses, teacherStudents, attendanceRecords, teacherUpcomingClasses] = await Promise.all([
          prisma.student.count(),
          prisma.teacher.count(),
          prisma.course.count(),
          prisma.course.count({
            where: { teacherId: teacher.id }
          }),
          prisma.student.count({
            where: {
              enrollments: {
                some: {
                  course: {
                    teacherId: teacher.id
                  }
                }
              }
            }
          }),
          prisma.attendance.findMany({
            where: {
              course: {
                teacherId: teacher.id
              }
            },
            take: 10,
            orderBy: { scannedAt: 'desc' },
            include: {
              student: {
                select: { firstName: true, lastName: true, studentId: true }
              },
              course: {
                select: { name: true, code: true }
              }
            }
          }),
          // Get upcoming classes for all courses (same as admin)
          prisma.classSchedule.findMany({
            where: {
              date: {
                gte: new Date()
              },
              isActive: true
            },
            include: {
              course: {
                select: {
                  id: true,
                  name: true,
                  code: true
                }
              }
            },
            orderBy: {
              date: 'asc'
            },
            take: 10
          })
        ])

        stats = {
          totalStudents: totalStudents,
          totalTeachers: totalTeachers,
          totalCourses: totalCourses,
          attendanceRate: 88 // Mock attendance rate
        }

        recentActivity = attendanceRecords.map(record => ({
          id: record.id,
          description: `${record.student.firstName} ${record.student.lastName} marked ${record.status} in ${record.course.name}`,
          time: record.scannedAt.toLocaleDateString(),
          type: 'attendance'
        }))

        upcomingClasses = teacherUpcomingClasses
      }
    } else if (user.role === 'STUDENT') {
      // Student can see their own data
      const student = await prisma.student.findUnique({
        where: { userId: user.id }
      })

      if (student) {
        const [enrollments, attendanceRecords] = await Promise.all([
          prisma.courseEnrollment.count({
            where: { studentId: student.id }
          }),
          prisma.attendance.findMany({
            where: { studentId: student.id },
            take: 10,
            orderBy: { createdAt: 'desc' },
            include: {
              course: {
                select: { name: true, code: true }
              }
            }
          })
        ])

        stats = {
          totalStudents: 1, // Just themselves
          totalTeachers: 0, // Students don't see teacher count
          totalCourses: enrollments,
          attendanceRate: 92 // Mock attendance rate
        }

        recentActivity = attendanceRecords.map(record => ({
          id: record.id,
          description: `You were marked ${record.status} in ${record.course.name}`,
          time: record.scannedAt.toLocaleDateString(),
          type: 'attendance'
        }))
      }
    }

    // Add upcoming classes to response for admin and teacher roles
    const response: any = {
      success: true,
      stats,
      recentActivity
    }

    if (user.role === 'ADMIN' || user.role === 'TEACHER') {
      response.upcomingClasses = upcomingClasses || []
    }

    return NextResponse.json(response)
  } catch (error) {
    console.error('Error fetching dashboard stats:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withAuth(handler)
