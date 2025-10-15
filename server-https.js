const { createServer } = require('https')
const { parse } = require('url')
const next = require('next')
const fs = require('fs')
const path = require('path')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = 3002

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

// Check if SSL certificates exist, if not create a simple HTTP server
const keyPath = path.join(__dirname, 'localhost-key.pem')
const certPath = path.join(__dirname, 'localhost.pem')

if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
  // SSL certificates exist, use HTTPS
  const httpsOptions = {
    key: fs.readFileSync(keyPath),
    cert: fs.readFileSync(certPath)
  }

  app.prepare().then(() => {
    createServer(httpsOptions, async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true)
        await handle(req, res, parsedUrl)
      } catch (err) {
        console.error('Error occurred handling', req.url, err)
        res.statusCode = 500
        res.end('internal server error')
      }
    })
      .once('error', (err) => {
        console.error(err)
        process.exit(1)
      })
      .listen(port, () => {
        console.log(`> Ready on https://${hostname}:${port}`)
        console.log('> Camera access should work with HTTPS!')
      })
  })
} else {
  // No SSL certificates, fall back to HTTP with warning
  console.log('⚠️  SSL certificates not found. Running HTTP server instead.')
  console.log('📝 To enable HTTPS for camera access:')
  console.log('   1. Run: npm run generate-ssl')
  console.log('   2. Or install OpenSSL and run the command manually')
  console.log('   3. Then restart with: npm run dev:https')
  console.log('')
  
  const { createServer: createHttpServer } = require('http')
  
  app.prepare().then(() => {
    createHttpServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true)
        await handle(req, res, parsedUrl)
      } catch (err) {
        console.error('Error occurred handling', req.url, err)
        res.statusCode = 500
        res.end('internal server error')
      }
    })
      .once('error', (err) => {
        console.error(err)
        process.exit(1)
      })
      .listen(port, () => {
        console.log(`> Ready on http://${hostname}:${port}`)
        console.log('> ⚠️  Camera access may not work without HTTPS')
        console.log('> 💡 Use the "Test Scan" button for testing without camera')
      })
  })
}
