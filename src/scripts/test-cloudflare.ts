import * as dotenv from 'dotenv';
import axios from 'axios';

// Load environment variables from .env file
dotenv.config();

const CLOUDFLARE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const SECRET_KEY = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY;

if (!SECRET_KEY) {
  console.error(
    'CLOUDFLARE_TURNSTILE_SECRET_KEY is not set in environment variables',
  );
  process.exit(1);
}

// This is a dummy token for testing - it will always fail verification
// but it will tell us if the API is accessible and the secret key is being sent
const DUMMY_TOKEN = 'dummy_token';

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

    // We expect this to fail because we're using a dummy token
    // But we should get a proper error response from Cloudflare
    if (
      response.data &&
      !response.data.success &&
      response.data['error-codes']
    ) {
      console.log(
        '\n✅ API connection successful (expected failure with dummy token)',
      );
      console.log('Error codes:', response.data['error-codes']);

      // Check if the error is because of an invalid token (expected)
      // rather than an invalid secret key
      if (response.data['error-codes'].includes('invalid-input-response')) {
        console.log(
          '✅ Secret key appears to be valid (error is due to invalid token, as expected)',
        );
      } else if (
        response.data['error-codes'].includes('invalid-input-secret')
      ) {
        console.log('❌ Secret key is invalid');
      }
    } else {
      console.log('❌ Unexpected response from Cloudflare Turnstile API');
    }
  } catch (error) {
    console.error('Error testing Cloudflare Turnstile API:');
    console.error(error.message);

    if (error.response) {
      console.error('Response data:', error.response.data);
    }
  }
}

testCloudflareAPI();
