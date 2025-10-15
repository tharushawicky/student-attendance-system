'use client'

import { useState, useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import QrScanner from 'qr-scanner'

interface ProperQRScannerProps {
  onScan: (data: string) => void
  onError?: (error: string) => void
  className?: string
}

export default function ProperQRScanner({ onScan, onError, className = '' }: ProperQRScannerProps) {
  const [status, setStatus] = useState('Initializing...')
  const [error, setError] = useState('')
  const [scannedData, setScannedData] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [hasPermission, setHasPermission] = useState<boolean | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const qrScannerRef = useRef<QrScanner | null>(null)

  useEffect(() => {
    return () => {
      if (qrScannerRef.current) {
        qrScannerRef.current.destroy()
        qrScannerRef.current = null
      }
    }
  }, [])

  const startScanning = async () => {
    try {
      setStatus('Starting QR scanner...')
      setError('')
      setHasPermission(null)
      
      if (!videoRef.current) {
        console.log('Video element not ready yet, retrying...')
        setTimeout(startScanning, 100)
        return
      }

      // Check camera permissions first
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true })
        stream.getTracks().forEach(track => track.stop())
        setHasPermission(true)
      } catch (permError: any) {
        setHasPermission(false)
        throw permError
      }

      // Create QR scanner instance
      const qrScanner = new QrScanner(
        videoRef.current,
        (result) => {
          console.log('QR Code detected:', result.data)
          setScannedData(result.data)
          setStatus('QR Code detected!')
          setIsScanning(false)
          onScan(result.data)
          
          // Stop scanning after detection
          qrScanner.stop()
          qrScanner.destroy()
          qrScannerRef.current = null
          
          // Auto-restart after 3 seconds
          setTimeout(() => {
            startScanning()
          }, 3000)
        },
        {
          highlightScanRegion: true,
          highlightCodeOutline: true,
          preferredCamera: 'environment',
          maxScansPerSecond: 5,
          returnDetailedScanResult: false
        }
      )

      qrScannerRef.current = qrScanner
      
      // Start scanning
      await qrScanner.start()
      setIsScanning(true)
      setStatus('Camera ready - Scanning for QR codes...')
      
    } catch (err: any) {
      console.error('QR Scanner error:', err)
      setHasPermission(false)
      
      let errorMessage = 'QR Scanner failed to start'
      if (err.name === 'NotAllowedError') {
        errorMessage = 'Camera permission denied. Please allow camera access and refresh the page.'
      } else if (err.name === 'NotFoundError') {
        errorMessage = 'No camera found. Please connect a camera and try again.'
      } else if (err.name === 'NotSupportedError') {
        errorMessage = 'Camera not supported in this browser. Please try Chrome, Firefox, or Edge.'
      } else if (err.name === 'NotReadableError') {
        errorMessage = 'Camera is being used by another application. Please close other apps and try again.'
      } else if (err.message.includes('HTTPS')) {
        errorMessage = 'Camera access requires HTTPS. Please use https://localhost:3000'
      }
      
      setError(errorMessage)
      if (onError) {
        onError(errorMessage)
      }
    }
  }

  const stopScanning = () => {
    setIsScanning(false)
    
    if (qrScannerRef.current) {
      qrScannerRef.current.stop()
      qrScannerRef.current.destroy()
      qrScannerRef.current = null
    }
    
    setStatus('Scanner stopped')
  }

  const simulateQRScan = () => {
    const testStudentIds = ['STU001', 'STU002', 'STU003', 'STU004', 'STU005']
    const randomId = testStudentIds[Math.floor(Math.random() * testStudentIds.length)]
    setScannedData(randomId)
    onScan(randomId)
    setStatus('QR Code detected!')
  }

  const manualQRInput = () => {
    const input = prompt('Enter student ID manually (e.g., STU001):')
    if (input && input.trim()) {
      setScannedData(input.trim())
      onScan(input.trim())
      setStatus('QR Code detected!')
    }
  }

  const retryCamera = () => {
    setError('')
    setHasPermission(null)
    stopScanning()
    setTimeout(() => {
      startScanning()
    }, 500)
  }

  // Auto-start scanning when component mounts
  useEffect(() => {
    // Add a delay to ensure video element is mounted
    const timer = setTimeout(() => {
      startScanning()
    }, 300)
    
    return () => clearTimeout(timer)
  }, [])

  // Loading state
  if (hasPermission === null && !error) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={`flex items-center justify-center p-8 ${className}`}
      >
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"
          />
          <p className="text-gray-600">{status}</p>
        </div>
      </motion.div>
    )
  }

  // Error state
  if (hasPermission === false || error) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className={`flex items-center justify-center p-8 ${className}`}
      >
        <div className="text-center">
          <motion.div
            whileHover={{ scale: 1.1 }}
            className="text-6xl mb-4"
          >
            📷
          </motion.div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Camera Access Required
          </h3>
          <p className="text-gray-600 mb-4">
            {error || 'Please allow camera access to scan QR codes'}
          </p>
          <div className="space-x-4">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={retryCamera}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Retry Camera
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={simulateQRScan}
              className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Test Scan
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={manualQRInput}
              className="bg-orange-600 text-white px-6 py-3 rounded-lg hover:bg-orange-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Manual Input
            </motion.button>
          </div>
        </div>
      </motion.div>
    )
  }

  // Scanning state
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className={`${className}`}
    >
      <div className="bg-white/80 backdrop-blur-md rounded-2xl shadow-xl overflow-hidden border border-white/20">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            QR Code Scanner
          </h3>
          <p className="text-sm text-gray-600">
            Position the QR code within the camera view
          </p>
        </div>
        
        <div className="relative">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-64 bg-black"
          />
          
          {/* Overlay with scanning frame */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute inset-0 bg-black bg-opacity-30"></div>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
              <motion.div
                animate={{
                  scale: [1, 1.05, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="w-64 h-64 border-2 border-white rounded-2xl relative"
              >
                {/* Corner decorations */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>
                
                {/* Scanning line */}
                <motion.div
                  animate={{
                    y: [0, 240, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                  className="absolute left-0 w-full h-1 bg-gradient-to-r from-transparent via-blue-500 to-transparent"
                />
              </motion.div>
            </div>
          </div>
        </div>
        
        <div className="p-6 bg-gradient-to-r from-blue-50 to-green-50">
          <div className="flex items-center justify-center space-x-3">
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="w-3 h-3 bg-blue-500 rounded-full"
            />
            <span className="text-sm text-gray-600 font-medium">{status}</span>
            <motion.div
              animate={{
                scale: [1, 1.2, 1],
                opacity: [0.5, 1, 0.5],
              }}
              transition={{
                duration: 1.5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5
              }}
              className="w-3 h-3 bg-green-500 rounded-full"
            />
          </div>
          
          {/* Last scan result */}
          {scannedData && (
            <div className="mt-4 bg-green-100 border border-green-300 rounded-lg p-3">
              <p className="text-green-800 font-medium">Last Scan: {scannedData}</p>
            </div>
          )}
          
          <div className="mt-4 text-center space-x-3">
            <button
              onClick={simulateQRScan}
              className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 text-sm"
            >
              Test Scan
            </button>
            <button
              onClick={manualQRInput}
              className="bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 text-sm"
            >
              Manual Input
            </button>
            <button
              onClick={stopScanning}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 text-sm"
            >
              Stop Scanner
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
