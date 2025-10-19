import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

// Load environment variables from .env file
dotenv.config();

console.log('Cloudflare Turnstile Key Fixer');
console.log('=============================');

// Check for Cloudflare Turnstile keys
const siteKey = process.env.CLOUDFLARE_TURNSTILE_SITE_KEY;
const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;

console.log('Current Cloudflare Turnstile Configuration:');
console.log(
  `- CLOUDFLARE_TURNSTILE_SITE_KEY: ${siteKey ? `${siteKey.substring(0, 10)}...` : 'NOT SET'}`,
);
console.log(
  `- CLOUDFLARE_TURNSTILE_SECRET_KEY: ${secretKey ? `${secretKey.substring(0, 10)}...` : 'NOT SET'}`,
);

// Check if the keys are set
if (!siteKey && !secretKey) {
  console.log('❌ Both Cloudflare Turnstile keys are missing');
  process.exit(1);
}

// Check if the keys are the same
if (siteKey === secretKey) {
  console.log('❌ Site key and secret key are the same. This is incorrect.');
  console.log('The site key and secret key should be different.');

  // Ask the user for the correct keys
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  rl.question('Enter the correct site key (public key): ', (newSiteKey) => {
    rl.question(
      'Enter the correct secret key (private key): ',
      (newSecretKey) => {
        // Check if the new keys are different
        if (newSiteKey === newSecretKey) {
          console.log(
            '❌ The new keys are still the same. Please provide different keys.',
          );
          rl.close();
          process.exit(1);
        }

        // Update the .env file
        const envPath = path.resolve(process.cwd(), '.env');
        if (fs.existsSync(envPath)) {
          let envContent = fs.readFileSync(envPath, 'utf8');

          // Replace the keys
          envContent = envContent.replace(
            /CLOUDFLARE_TURNSTILE_SITE_KEY=.*/g,
            `CLOUDFLARE_TURNSTILE_SITE_KEY=${newSiteKey}`,
          );
          envContent = envContent.replace(
            /CLOUDFLARE_TURNSTILE_SECRET_KEY=.*/g,
            `CLOUDFLARE_TURNSTILE_SECRET_KEY=${newSecretKey}`,
          );

          // Write the updated content back to the .env file
          fs.writeFileSync(envPath, envContent);

          console.log('✅ .env file updated with the new keys');
        } else {
          console.log('❌ .env file does not exist at:', envPath);
        }

        rl.close();
      },
    );
  });
} else {
  console.log('✅ Site key and secret key are different. This is correct.');

  // Check if the keys match the expected format
  if (siteKey?.startsWith('0x4AAAAAA') && secretKey?.startsWith('0x4AAAAAA')) {
    console.log('✅ Keys appear to be in the correct format');
  } else {
    console.log(
      '❌ Keys do not match the expected format (should start with 0x4AAAAAA)',
    );
  }
}
