import { NextRequest, NextResponse } from 'next/server'
import { withTeacherAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  const user = (req as any).user

  try {
    if (req.method === 'GET') {
      // Get teacher settings
      const settings = await prisma.systemSettings.findFirst({
        where: {
          userId: user.id,
          category: 'TEACHER_SETTINGS'
        }
      })

      const defaultSettings = {
        notifications: {
          emailNotifications: true,
          attendanceAlerts: true,
          paymentReminders: true,
          systemUpdates: false
        },
        attendance: {
          autoMarkAbsent: false,
          gracePeriodMinutes: 15,
          requireRemarks: false
        },
        display: {
          theme: 'light',
          language: 'en',
          timezone: 'Asia/Colombo'
        }
      }

      return NextResponse.json({
        success: true,
        settings: settings ? JSON.parse(settings.value) : defaultSettings
      })
    }

    if (req.method === 'PUT') {
      // Update teacher settings
      const settings = await req.json()

      await prisma.systemSettings.upsert({
        where: {
          userId_category: {
            userId: user.id,
            category: 'TEACHER_SETTINGS'
          }
        },
        update: {
          value: JSON.stringify(settings)
        },
        create: {
          userId: user.id,
          category: 'TEACHER_SETTINGS',
          value: JSON.stringify(settings)
        }
      })

      return NextResponse.json({
        success: true,
        message: 'Settings saved successfully'
      })
    }

    return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
  } catch (error) {
    console.error('Error handling teacher settings:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withTeacherAuth(handler)
export const PUT = withTeacherAuth(handler)
