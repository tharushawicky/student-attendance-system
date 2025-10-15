import { NextRequest, NextResponse } from 'next/server'
import { withTeacherAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  const user = (req as any).user

  try {
    if (req.method === 'GET') {
      // Get teacher's payment history
      const { searchParams } = new URL(req.url)
      const month = searchParams.get('month')
      const year = searchParams.get('year')

      let payments

      if (user.role === 'ADMIN') {
        // Admin can see all payments
        payments = await prisma.payment.findMany({
          where: {
            ...(month && year ? {
              month: parseInt(month),
              year: parseInt(year)
            } : {})
          },
          include: {
            student: {
              select: {
                studentId: true,
                firstName: true,
                lastName: true
              }
            },
            course: {
              select: {
                name: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        })
      } else {
        // Teacher can only see payments for their courses
        payments = await prisma.payment.findMany({
          where: {
            course: {
              teacher: {
                userId: user.id
              }
            },
            ...(month && year ? {
              month: parseInt(month),
              year: parseInt(year)
            } : {})
          },
          include: {
            student: {
              select: {
                studentId: true,
                firstName: true,
                lastName: true
              }
            },
            course: {
              select: {
                name: true
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        })
      }

      return NextResponse.json({
        success: true,
        payments: payments.map(payment => ({
          id: payment.id,
          studentId: payment.student.studentId,
          studentName: `${payment.student.firstName} ${payment.student.lastName}`,
          courseName: payment.course.name,
          amount: payment.amount,
          status: payment.status,
          month: payment.month,
          year: payment.year,
          paidDate: payment.paidDate?.toISOString(),
          paymentMethod: payment.paymentMethod
        }))
      })
    }

    return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
  } catch (error) {
    console.error('Error handling teacher payments:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withTeacherAuth(handler)
