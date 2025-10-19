import * as dotenv from 'dotenv';
import axios from 'axios';

// Load environment variables from .env file
dotenv.config();

// Constants
const CLOUDFLARE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SECRET_KEY = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;
const SITE_KEY = process.env.CLOUDFLARE_TURNSTILE_SITE_KEY;
const DUMMY_TOKEN = 'test-token'; // This will fail, but it's just for testing the API

// Check if the secret key is set
if (!SECRET_KEY) {
  console.error(
    'CLOUDFLARE_TURNSTILE_SECRET_KEY is not set in the environment variables',
  );
  process.exit(1);
}

// Check if the site key is set
if (!SITE_KEY) {
  console.error(
    'CLOUDFLARE_TURNSTILE_SITE_KEY is not set in the environment variables',
  );
  process.exit(1);
}

console.log('Cloudflare Turnstile Test Script');
console.log('===============================');
console.log('Environment:');
console.log(`- NODE_ENV: ${process.env.NODE_ENV || 'not set'}`);
console.log(`- CLOUDFLARE_TURNSTILE_SITE_KEY: ${SITE_KEY.substring(0, 10)}...`);
console.log(
  `- CLOUDFLARE_TURNSTILE_SECRET_KEY: ${SECRET_KEY.substring(0, 10)}...`,
);
console.log(
  `- Keys match: ${SITE_KEY.substring(0, 10) === SECRET_KEY.substring(0, 10) ? 'YES' : 'NO'}`,
);
console.log();

async function testCloudflareAPI() {
  console.log('Testing Cloudflare Turnstile API...');
  console.log(
    `Using secret key with prefix: ${SECRET_KEY.substring(0, 10)}...`,
  );

  try {
    const formData = new URLSearchParams();
    formData.append('secret', SECRET_KEY);
    formData.append('response', DUMMY_TOKEN);

    console.log('Sending request to Cloudflare Turnstile API...');

    const response = await axios.post(CLOUDFLARE_VERIFY_URL, formData, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });

    console.log('Response received from Cloudflare Turnstile API:');
    console.log(JSON.stringify(response.data, null, 2));

    // Check if the response is as expected (should fail with invalid token)
    if (
      response.data &&
      !response.data.success &&
      response.data['error-codes']
    ) {
      console.log(
        '✅ API connection successful (expected failure with test token)',
      );
      console.log(`Error codes: ${response.data['error-codes'].join(', ')}`);
    } else {
      console.log('❌ Unexpected response from API');
    }
  } catch (error) {
    console.error('Error testing Cloudflare Turnstile API:');
    console.error(error.message);
    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

// Run the test
testCloudflareAPI();
