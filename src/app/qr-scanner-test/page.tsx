'use client'

import { useState } from 'react'
import ProperQRScanner from '@/components/ProperQRScanner'

export default function QRScannerTestPage() {
  const [scannedData, setScannedData] = useState<string[]>([])
  const [error, setError] = useState('')

  const handleScan = (data: string) => {
    console.log('QR Code scanned:', data)
    setScannedData(prev => [...prev, `${new Date().toLocaleTimeString()}: ${data}`])
    setError('')
  }

  const handleError = (errorMessage: string) => {
    console.error('QR Scanner error:', errorMessage)
    setError(errorMessage)
  }

  const clearScans = () => {
    setScannedData([])
    setError('')
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8 text-center">
          QR Scanner Test Page
        </h1>
        
        {/* Error Display */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <h3 className="font-semibold text-red-800 mb-2">Error:</h3>
            <p className="text-red-700">{error}</p>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* QR Scanner */}
          <div>
            <h2 className="text-xl font-semibold mb-4">QR Code Scanner</h2>
            <ProperQRScanner 
              onScan={handleScan}
              onError={handleError}
            />
          </div>

          {/* Scan Results */}
          <div>
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold">Scan Results</h2>
              <button
                onClick={clearScans}
                className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
              >
                Clear All
              </button>
            </div>
            
            <div className="bg-white rounded-lg shadow-md p-6 max-h-96 overflow-y-auto">
              {scannedData.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  No QR codes scanned yet. Try scanning a QR code or use the test buttons.
                </p>
              ) : (
                <div className="space-y-2">
                  {scannedData.map((scan, index) => (
                    <div
                      key={index}
                      className="p-3 bg-green-50 border border-green-200 rounded-lg"
                    >
                      <p className="text-green-800 font-medium">{scan}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-800 mb-3">How to Test:</h3>
          <ul className="text-blue-700 space-y-2">
            <li>• <strong>Camera Test:</strong> Click "Retry Camera" if camera doesn't start</li>
            <li>• <strong>Test Scan:</strong> Click "Test Scan" to simulate a QR code scan</li>
            <li>• <strong>Manual Input:</strong> Click "Manual Input" to enter a student ID manually</li>
            <li>• <strong>Real QR Code:</strong> Generate a QR code with student ID (e.g., "STU001") and scan it</li>
            <li>• <strong>HTTPS Required:</strong> Make sure you're using https://localhost:3000 for camera access</li>
          </ul>
        </div>

        {/* Test QR Codes */}
        <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-6">
          <h3 className="font-semibold text-gray-800 mb-3">Test QR Codes:</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {['STU001', 'STU002', 'STU003', 'STU004'].map(studentId => (
              <div key={studentId} className="text-center">
                <div className="bg-white p-4 rounded-lg border">
                  <div className="w-24 h-24 bg-gray-200 rounded flex items-center justify-center mb-2">
                    <span className="text-xs text-gray-600">QR Code</span>
                  </div>
                  <p className="text-sm font-medium">{studentId}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-600 mt-3">
            Generate QR codes with these student IDs to test the scanner
          </p>
        </div>
      </div>
    </div>
  )
}
