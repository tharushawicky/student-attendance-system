import { prisma } from './prisma'

export interface PaymentStatus {
  status: 'PAID' | 'PENDING' | 'OVERDUE' | 'GRACE_PERIOD'
  message: string
  daysPastDue?: number
}

export async function checkPaymentStatus(studentId: string, courseId: string, month: number, year: number): Promise<PaymentStatus> {
  const payment = await prisma.payment.findFirst({
    where: {
      studentId,
      courseId,
      month,
      year
    }
  })

  if (!payment) {
    return {
      status: 'PENDING',
      message: 'No payment record for this month'
    }
  }

  if (payment.status === 'PAID') {
    return {
      status: 'PAID',
      message: 'Payment up to date'
    }
  }

  // Grace period: days 1–14; Block from 15th
  const now = new Date()
  const firstOfMonth = new Date(payment.year, payment.month - 1, 1)
  const graceEnd = new Date(payment.year, payment.month - 1, 14)
  const blockStart = new Date(payment.year, payment.month - 1, 15)

  if (now <= graceEnd) {
    if (payment.status !== 'GRACE_PERIOD') {
      await prisma.payment.update({
        where: { id: payment.id },
        data: { status: 'GRACE_PERIOD', gracePeriodStart: firstOfMonth, gracePeriodEnd: graceEnd }
      })
    }
    return { status: 'GRACE_PERIOD', message: 'Within grace period (days 1–14)' }
  }

  if (now >= blockStart) {
    const daysPastDue = Math.floor((now.getTime() - blockStart.getTime()) / (1000 * 60 * 60 * 24))
    if (payment.status !== 'OVERDUE') {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: 'OVERDUE' } })
    }
    return { status: 'OVERDUE', message: 'Payment overdue from 15th', daysPastDue }
  }

  return { status: 'PENDING', message: 'Payment pending' }
}

export async function createMonthlyPayments(studentId: string, courseIds: string[], month: number, year: number) {
  const dueDate = new Date(year, month - 1, 1) // First day of the month
  const gracePeriodStart = new Date(dueDate)
  const gracePeriodEnd = new Date(dueDate)
  gracePeriodEnd.setDate(14)

  // Get course fees
  const courses = await prisma.course.findMany({
    where: { id: { in: courseIds } },
    select: { id: true, fee: true }
  })

  for (const course of courses) {
    await prisma.payment.upsert({
      where: {
        // emulate composite unique using unique constraint id; use manual find then create if not exist
        // Prisma upsert requires a unique field; since we don't have a dedicated unique for (studentId, courseId, month, year) in client, fallback to find/create
        id: 'non-existent'
      },
      update: {},
      create: {
        studentId,
        courseId: course.id,
        amount: Number(course.fee),
        month,
        year,
        dueDate,
        gracePeriodStart,
        gracePeriodEnd,
        status: 'GRACE_PERIOD'
      }
    }).catch(async () => {
      const existing = await prisma.payment.findFirst({
        where: { studentId, courseId: course.id, month, year }
      })
      if (!existing) {
        await prisma.payment.create({
          data: {
            studentId,
            courseId: course.id,
            amount: Number(course.fee),
            month,
            year,
            dueDate,
            gracePeriodStart,
            gracePeriodEnd,
            status: 'GRACE_PERIOD'
          }
        })
      }
    })
  }
}

export async function markPaymentAsPaid(studentId: string, month: number, year: number) {
  await prisma.payment.updateMany({
    where: { studentId, month, year, status: { in: ['PENDING', 'GRACE_PERIOD', 'OVERDUE'] } },
    data: { status: 'PAID', paidDate: new Date() }
  })
}

export async function getStudentPaymentHistory(studentId: string) {
  return await prisma.payment.findMany({
    where: { studentId },
    orderBy: [
      { year: 'desc' },
      { month: 'desc' }
    ]
  })
}

export async function getOverdueStudents() {
  const currentDate = new Date()
  const currentMonth = currentDate.getMonth() + 1
  const currentYear = currentDate.getFullYear()

  return await prisma.student.findMany({
    where: {
      isActive: true,
      payments: {
        some: {
          status: 'OVERDUE',
          year: currentYear
        }
      }
    },
    include: {
      user: {
        select: {
          email: true
        }
      },
      payments: {
        where: {
          year: currentYear,
          status: 'OVERDUE'
        }
      }
    }
  })
}
