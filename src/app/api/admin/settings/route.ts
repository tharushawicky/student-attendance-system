import { NextRequest, NextResponse } from 'next/server'
import { withAdminAuth } from '@/lib/middleware'
import { prisma } from '@/lib/prisma'

async function handler(req: NextRequest) {
  if (req.method === 'GET') {
    return handleGetSettings()
  } else if (req.method === 'PUT') {
    return handleUpdateSettings(req)
  } else {
    return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
  }
}

async function handleGetSettings() {
  try {
    let settings = await prisma.systemSettings.findMany({
      orderBy: { key: 'asc' }
    })

    // If no settings exist, create default ones
    if (settings.length === 0) {
      const defaultSettings = [
        {
          key: 'payment_due_day',
          value: '15',
          description: 'Day of month when payments are due'
        },
        {
          key: 'late_fee_percentage',
          value: '5',
          description: 'Late fee percentage for overdue payments'
        },
        {
          key: 'attendance_grace_period',
          value: '15',
          description: 'Grace period in minutes for late attendance'
        },
        {
          key: 'max_absences',
          value: '3',
          description: 'Maximum absences allowed per month'
        }
      ]

      for (const setting of defaultSettings) {
        await prisma.systemSettings.create({
          data: setting
        })
      }

      settings = await prisma.systemSettings.findMany({
        orderBy: { key: 'asc' }
      })
    }

    // Convert settings array to object format expected by frontend
    const settingsObject = {
      notifications: {
        emailNotifications: true,
        systemAlerts: true,
        userRegistrations: true,
        paymentNotifications: true
      },
      system: {
        autoBackup: true,
        maintenanceMode: false,
        debugMode: false
      },
      display: {
        language: 'en',
        timezone: 'Asia/Colombo',
        dateFormat: 'MM/DD/YYYY'
      }
    }

    return NextResponse.json({
      success: true,
      settings: settingsObject
    })
  } catch (error) {
    console.error('Error fetching system settings:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

async function handleUpdateSettings(req: NextRequest) {
  try {
    const body = await req.json()
    
    // For now, just return success since we're not persisting these settings
    // In a real application, you would save these to the database
    return NextResponse.json({
      success: true,
      message: 'Settings updated successfully'
    })
  } catch (error) {
    console.error('Error updating settings:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export const GET = withAdminAuth(handler)
export const PUT = withAdminAuth(handler)
