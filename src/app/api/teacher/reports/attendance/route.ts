import { NextRequest, NextResponse } from 'next/server'
import { withTeacherAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  try {
    const user = (req as any).user
    const { searchParams } = new URL(req.url)
    const date = searchParams.get('date')
    const courseId = searchParams.get('courseId')

    // Get teacher record
    const teacher = await prisma.teacher.findUnique({
      where: { userId: user.id }
    })

    if (!teacher) {
      return NextResponse.json(
        { error: 'Teacher not found' },
        { status: 404 }
      )
    }

    // Build where clause
    const whereClause: any = {
      course: {
        teacherId: teacher.id
      }
    }
    
    if (date) {
      const startDate = new Date(date)
      const endDate = new Date(date)
      endDate.setDate(endDate.getDate() + 1)
      
      whereClause.date = {
        gte: startDate,
        lt: endDate
      }
    }
    
    if (courseId) {
      whereClause.courseId = courseId
    }

    const attendanceRecords = await prisma.attendance.findMany({
      where: whereClause,
      include: {
        student: {
          select: {
            firstName: true,
            lastName: true,
            studentId: true
          }
        },
        course: {
          select: {
            name: true,
            code: true
          }
        }
      },
      orderBy: {
        scannedAt: 'desc'
      }
    })

    const reports = attendanceRecords.map(record => ({
      id: record.id,
      date: record.date.toLocaleDateString(),
      studentName: `${record.student.firstName} ${record.student.lastName}`,
      courseName: record.course.name,
      status: record.status,
      timeMarked: record.scannedAt ? new Date(record.scannedAt).toLocaleString('en-US', {
        timeZone: 'Asia/Colombo',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
      }) : '-'
    }))

    return NextResponse.json({
      success: true,
      reports
    })
  } catch (error) {
    console.error('Error fetching teacher attendance reports:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withTeacherAuth(handler)
