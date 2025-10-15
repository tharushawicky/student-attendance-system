import { NextRequest, NextResponse } from 'next/server'
import { withAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  if (req.method === 'POST') {
    try {
      const { studentId, courseId } = await req.json()

      if (!studentId || !courseId) {
        return NextResponse.json(
          { error: 'Student ID and Course ID are required' },
          { status: 400 }
        )
      }

      // Find student
      const student = await prisma.student.findFirst({
        where: { studentId }
      })

      if (!student) {
        return NextResponse.json(
          { error: 'Student not found' },
          { status: 404 }
        )
      }

      // Find course
      const course = await prisma.course.findFirst({
        where: { id: courseId }
      })

      if (!course) {
        return NextResponse.json(
          { error: 'Course not found' },
          { status: 404 }
        )
      }

      // Get current month and year
      const now = new Date()
      const currentMonth = now.getMonth() + 1
      const currentYear = now.getFullYear()

      // Find payment for current month
      const payment = await prisma.payment.findFirst({
        where: {
          studentId: student.id,
          courseId: course.id,
          month: currentMonth,
          year: currentYear
        }
      })

      let paymentStatus = 'NO_PAYMENT_RECORD'
      let canAttend = true
      let message = ''

      if (payment) {
        paymentStatus = payment.status

        // Recompute status based on date boundaries: days 1–14 grace, from 15th block
        const firstOfMonth = new Date(currentYear, currentMonth - 1, 1)
        const graceEnd = new Date(currentYear, currentMonth - 1, 14)
        const blockStart = new Date(currentYear, currentMonth - 1, 15)

        if (payment.status === 'PAID') {
          canAttend = true
          message = 'Payment completed. Attendance allowed.'
        } else {
          if (now <= graceEnd) {
            // within first 14 days
            if (payment.status !== 'GRACE_PERIOD' && payment.status !== 'PENDING') {
              await prisma.payment.update({ where: { id: payment.id }, data: { status: 'GRACE_PERIOD', gracePeriodStart: firstOfMonth, gracePeriodEnd: graceEnd } })
              paymentStatus = 'GRACE_PERIOD'
            }
            canAttend = true
            message = 'Payment pending for this month. Grace period active (days 1–14).'
          } else if (now >= blockStart) {
            if (payment.status !== 'OVERDUE') {
              await prisma.payment.update({ where: { id: payment.id }, data: { status: 'OVERDUE' } })
              paymentStatus = 'OVERDUE'
            }
            canAttend = false
            message = 'Payment overdue. Attendance blocked from the 15th until payment.'
          } else {
            canAttend = true
            message = 'Payment pending. Attendance allowed.'
          }
        }
      } else {
        // No payment record exists - create one automatically using first-of-month due date
        const firstOfMonth = new Date(currentYear, currentMonth - 1, 1)
        const graceEnd = new Date(currentYear, currentMonth - 1, 14)
        const blockStart = new Date(currentYear, currentMonth - 1, 15)

        let status: 'PENDING' | 'GRACE_PERIOD' | 'OVERDUE' = 'PENDING'
        if (now <= graceEnd) {
          status = 'GRACE_PERIOD'
          canAttend = true
          message = 'Payment pending for this month. Grace period active (days 1–14).'
        } else if (now >= blockStart) {
          status = 'OVERDUE'
          canAttend = false
          message = 'Payment overdue. Attendance blocked from the 15th until payment.'
        } else {
          canAttend = true
          message = 'Payment pending. Attendance allowed.'
        }

        const created = await prisma.payment.create({
          data: {
            studentId: student.id,
            courseId: course.id,
            month: currentMonth,
            year: currentYear,
            amount: course.fee,
            status,
            dueDate: firstOfMonth,
            gracePeriodStart: firstOfMonth,
            gracePeriodEnd: graceEnd
          }
        })

        paymentStatus = created.status
      }

      return NextResponse.json({
        success: true,
        canAttend,
        paymentStatus,
        message,
        student: {
          id: student.id,
          studentId: student.studentId,
          firstName: student.firstName,
          lastName: student.lastName
        },
        course: {
          id: course.id,
          code: course.code,
          name: course.name,
          fee: course.fee
        },
        currentMonth,
        currentYear
      })
    } catch (error) {
      console.error('Error checking payment status:', error)
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      )
    }
  } else {
    return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
  }
}

export const POST = withAuth(handler)
