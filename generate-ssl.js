const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('Generating SSL certificates for local development...');

try {
  // Check if certificates already exist
  const keyPath = path.join(__dirname, 'localhost-key.pem');
  const certPath = path.join(__dirname, 'localhost.pem');
  
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    console.log('SSL certificates already exist. Skipping generation.');
    process.exit(0);
  }

  // Generate self-signed certificate
  const command = `openssl req -x509 -out localhost.pem -keyout localhost-key.pem -newkey rsa:2048 -nodes -sha256 -subj "/CN=localhost" -days 365`;
  
  execSync(command, { stdio: 'inherit' });
  
  console.log('✅ SSL certificates generated successfully!');
  console.log('📁 Files created:');
  console.log('   - localhost.pem (certificate)');
  console.log('   - localhost-key.pem (private key)');
  console.log('');
  console.log('🚀 You can now run: npm run dev:https');
  console.log('🌐 Access your app at: https://localhost:3002');
  
} catch (error) {
  console.error('❌ Error generating SSL certificates:', error.message);
  console.log('');
  console.log('💡 Alternative solutions:');
  console.log('   1. Install OpenSSL: https://slproweb.com/products/Win32OpenSSL.html');
  console.log('   2. Use WSL (Windows Subsystem for Linux)');
  console.log('   3. Use Docker with OpenSSL');
  console.log('   4. Use the regular HTTP server: npm run dev');
  console.log('');
  console.log('📝 Note: Camera access requires HTTPS in production, but may work with HTTP in development.');
}
