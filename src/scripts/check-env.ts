import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

// Load environment variables from .env file
dotenv.config();

console.log('Environment Variable Check');
console.log('=========================');

// Check for Cloudflare Turnstile keys
const siteKey = process.env.CLOUDFLARE_TURNSTILE_SITE_KEY;
const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;

console.log('Cloudflare Turnstile Configuration:');
console.log(
  `- CLOUDFLARE_TURNSTILE_SITE_KEY: ${siteKey ? `${siteKey.substring(0, 10)}...` : 'NOT SET'}`,
);
console.log(
  `- CLOUDFLARE_TURNSTILE_SECRET_KEY: ${secretKey ? `${secretKey.substring(0, 10)}...` : 'NOT SET'}`,
);

if (siteKey && secretKey) {
  console.log('✅ Both Cloudflare Turnstile keys are set');

  // Check if the keys match the expected format
  if (siteKey.startsWith('0x4AAAAAA') && secretKey.startsWith('0x4AAAAAA')) {
    console.log('✅ Keys appear to be in the correct format');
  } else {
    console.log(
      '❌ Keys do not match the expected format (should start with 0x4AAAAAA)',
    );
  }

  // Check if the keys are a matching pair
  if (siteKey.substring(0, 10) === secretKey.substring(0, 10)) {
    console.log('✅ Site key and secret key appear to be a matching pair');
  } else {
    console.log(
      '❌ Site key and secret key do not appear to be a matching pair',
    );
  }
} else {
  console.log('❌ One or both Cloudflare Turnstile keys are missing');
}

// Check for .env file
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  console.log('\n.env file exists at:', envPath);

  // Read the .env file
  const envContent = fs.readFileSync(envPath, 'utf8');

  // Check for Cloudflare Turnstile keys in the .env file
  const siteKeyInFile = envContent.includes('CLOUDFLARE_TURNSTILE_SITE_KEY');
  const secretKeyInFile = envContent.includes(
    'CLOUDFLARE_TURNSTILE_SECRET_KEY',
  );

  console.log(
    `- CLOUDFLARE_TURNSTILE_SITE_KEY in .env file: ${siteKeyInFile ? 'YES' : 'NO'}`,
  );
  console.log(
    `- CLOUDFLARE_TURNSTILE_SECRET_KEY in .env file: ${secretKeyInFile ? 'YES' : 'NO'}`,
  );
} else {
  console.log('\n❌ .env file does not exist at:', envPath);
}

console.log('\nNode Environment:', process.env.NODE_ENV || 'not set');
