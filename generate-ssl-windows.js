const fs = require('fs');
const { execSync } = require('child_process');

console.log('🔐 Generating SSL certificates for Windows...\n');

try {
  // Check if certificates already exist
  const keyPath = 'localhost-key.pem';
  const certPath = 'localhost.pem';
  
  if (fs.existsSync(keyPath) && fs.existsSync(certPath)) {
    console.log('✅ SSL certificates already exist. Skipping generation.');
    process.exit(0);
  }

  // Try different methods to generate certificates
  let success = false;

  // Method 1: Try PowerShell with .NET
  try {
    console.log('🔄 Trying PowerShell method...');
    const psCommand = `
      $cert = New-SelfSignedCertificate -DnsName "localhost" -CertStoreLocation "cert:\\LocalMachine\\My" -NotAfter (Get-Date).AddDays(365)
      $pwd = ConvertTo-SecureString -String "password" -Force -AsPlainText
      Export-PfxCertificate -Cert $cert -FilePath "localhost.pfx" -Password $pwd
      $certPath = "cert:\\LocalMachine\\My\\$($cert.Thumbprint)"
      $cert = Get-Item -Path $certPath
      Export-Certificate -Cert $cert -FilePath "localhost.cer"
    `;
    
    execSync(`powershell -Command "${psCommand}"`, { stdio: 'pipe' });
    
    // Convert PFX to PEM using PowerShell
    const convertCommand = `
      $pfx = New-Object System.Security.Cryptography.X509Certificates.X509Certificate2("localhost.pfx", "password")
      $certPem = "-----BEGIN CERTIFICATE-----`n" + [System.Convert]::ToBase64String($pfx.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert), [System.Base64FormattingOptions]::InsertLineBreaks) + "`n-----END CERTIFICATE-----"
      $keyPem = "-----BEGIN PRIVATE KEY-----`n" + [System.Convert]::ToBase64String($pfx.PrivateKey.ExportPkcs8PrivateKey(), [System.Base64FormattingOptions]::InsertLineBreaks) + "`n-----END PRIVATE KEY-----"
      $certPem | Out-File -FilePath "localhost.pem" -Encoding ASCII
      $keyPem | Out-File -FilePath "localhost-key.pem" -Encoding ASCII
    `;
    
    execSync(`powershell -Command "${convertCommand}"`, { stdio: 'pipe' });
    
    // Clean up temporary files
    try {
      fs.unlinkSync('localhost.pfx');
      fs.unlinkSync('localhost.cer');
    } catch (e) {
      // Ignore cleanup errors
    }
    
    success = true;
    console.log('✅ SSL certificates generated using PowerShell!');
    
  } catch (error) {
    console.log('❌ PowerShell method failed:', error.message);
  }

  // Method 2: Try Node.js crypto (fallback)
  if (!success) {
    try {
      console.log('🔄 Trying Node.js crypto method...');
      const crypto = require('crypto');
      const forge = require('node-forge');
      
      // Generate a key pair
      const keypair = forge.pki.rsa.generateKeyPair(2048);
      const cert = forge.pki.createCertificate();
      
      cert.publicKey = keypair.publicKey;
      cert.serialNumber = '01';
      cert.validity.notBefore = new Date();
      cert.validity.notAfter = new Date();
      cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
      
      const attrs = [{
        name: 'commonName',
        value: 'localhost'
      }, {
        name: 'countryName',
        value: 'US'
      }, {
        shortName: 'ST',
        value: 'State'
      }, {
        name: 'localityName',
        value: 'City'
      }, {
        name: 'organizationName',
        value: 'Test'
      }, {
        shortName: 'OU',
        value: 'Test'
      }];
      
      cert.setSubject(attrs);
      cert.setIssuer(attrs);
      cert.sign(keypair.privateKey);
      
      // Convert to PEM format
      const certPem = forge.pki.certificateToPem(cert);
      const keyPem = forge.pki.privateKeyToPem(keypair.privateKey);
      
      fs.writeFileSync('localhost.pem', certPem);
      fs.writeFileSync('localhost-key.pem', keyPem);
      
      success = true;
      console.log('✅ SSL certificates generated using Node.js crypto!');
      
    } catch (error) {
      console.log('❌ Node.js crypto method failed:', error.message);
    }
  }

  if (success) {
    console.log('\n🎉 SSL certificates generated successfully!');
    console.log('📁 Files created:');
    console.log('   - localhost.pem (certificate)');
    console.log('   - localhost-key.pem (private key)');
    console.log('');
    console.log('🚀 You can now run: npm run dev:https');
    console.log('🌐 Access your app at: https://localhost:3002');
    console.log('📱 Camera access should now work!');
  } else {
    console.log('\n❌ Could not generate SSL certificates automatically.');
    console.log('');
    console.log('💡 Manual solutions:');
    console.log('   1. Install OpenSSL for Windows: https://slproweb.com/products/Win32OpenSSL.html');
    console.log('   2. Use WSL (Windows Subsystem for Linux)');
    console.log('   3. Use Docker with OpenSSL');
    console.log('   4. Use the regular HTTP server: npm run dev');
    console.log('');
    console.log('📝 Note: Camera access requires HTTPS in production, but may work with HTTP in development.');
    console.log('🎯 You can still test QR functionality using the "Test Scan" and "Manual Input" buttons.');
  }

} catch (error) {
  console.error('❌ Error generating SSL certificates:', error.message);
  console.log('\n🎯 You can still test QR functionality using the "Test Scan" and "Manual Input" buttons.');
}
