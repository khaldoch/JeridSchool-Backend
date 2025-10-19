# Cloudflare Turnstile Captcha Integration Guide for React Frontend

## Overview

This guide explains how to integrate Cloudflare Turnstile captcha with your React frontend application to work with our backend API. The captcha is required for the B2C client registration process to prevent automated bot registrations.

## Prerequisites

- React application
- Access to the Cloudflare Turnstile site key: `0x4AAAAAABd-mE5vPUgrVDgc`

## Implementation Steps

### 1. Install the React Turnstile Package

```bash
npm install @marsidev/react-turnstile
# or
yarn add @marsidev/react-turnstile
```

### 2. Import and Use the Turnstile Component

```jsx
import { Turnstile } from '@marsidev/react-turnstile';
import { useState } from 'react';

function RegistrationForm() {
  const [captchaToken, setCaptchaToken] = useState('');
  const [formData, setFormData] = useState({
    firstname: '',
    lastname: '',
    email: '',
    password: '',
    // other form fields...
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!captchaToken) {
      alert('Please complete the captcha verification');
      return;
    }
    
    try {
      const response = await fetch('/b2c-client/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          captchaToken: captchaToken
        }),
      });
      
      const data = await response.json();
      
      if (response.ok) {
        // Handle successful registration
        console.log('Registration successful!', data);
      } else {
        // Handle errors
        console.error('Registration failed:', data.message);
        
        // If captcha failed, reset it
        if (data.message && data.message.includes('captcha')) {
          // Reset the captcha
          setCaptchaToken('');
          // You'll need to implement a way to reset the Turnstile widget
        }
      }
    } catch (error) {
      console.error('Error during registration:', error);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Your form fields here */}
      <input
        type="text"
        placeholder="First Name"
        value={formData.firstname}
        onChange={(e) => setFormData({...formData, firstname: e.target.value})}
        required
      />
      {/* Add other form fields */}
      
      {/* Captcha component */}
      <div className="captcha-container">
        <Turnstile
          siteKey="0x4AAAAAABd-mE5vPUgrVDgc"
          onSuccess={(token) => setCaptchaToken(token)}
          onError={() => {
            console.error('Captcha error');
            setCaptchaToken('');
          }}
          onExpire={() => {
            console.warn('Captcha expired');
            setCaptchaToken('');
          }}
        />
      </div>
      
      <button type="submit" disabled={!captchaToken}>
        Register
      </button>
    </form>
  );
}
```

### 3. Verify Captcha Token (Optional Pre-check)

You can optionally verify the captcha token before submitting the full registration form:

```jsx
const verifyCaptcha = async () => {
  if (!captchaToken) return;
  
  try {
    const response = await fetch('/b2c-client/verify-captcha', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ token: captchaToken }),
    });
    
    const data = await response.json();
    
    if (data.success) {
      console.log('Captcha verification successful');
      // Proceed with form submission
    } else {
      console.error('Captcha verification failed:', data.message);
      // Reset the captcha
      setCaptchaToken('');
      // You'll need to implement a way to reset the Turnstile widget
    }
  } catch (error) {
    console.error('Error verifying captcha:', error);
  }
};
```

## Important Notes

1. **Token Handling**:
   - The backend expects the captcha token in the `captchaToken` field of the registration request
   - The token is required for successful registration
   - If the token is invalid or expired, the registration will fail

2. **Error Handling**:
   - If you receive a captcha verification error, reset the captcha widget and ask the user to try again
   - Common error messages include "Captcha verification failed" or "Invalid token"

3. **Token Expiration**:
   - Captcha tokens expire after a certain period (usually 5 minutes)
   - Implement the `onExpire` callback to handle token expiration
   - Reset the form or notify the user if the token expires before submission

4. **Styling**:
   - The Turnstile widget can be styled using CSS
   - Ensure the widget is clearly visible and accessible to users

## Troubleshooting

If you encounter issues with the captcha integration:

1. **Check the Network Tab**:
   - Inspect the request payload to ensure the `captchaToken` is being sent
   - Check the response for specific error messages

2. **Verify Site Key**:
   - Ensure you're using the correct site key: `0x4AAAAAABd-mE5vPUgrVDgc`

3. **Test in Incognito Mode**:
   - Some browser extensions can interfere with captcha functionality

4. **Check Console Logs**:
   - Look for any errors related to the Turnstile widget

## Backend API Endpoints

- **Registration**: `POST /b2c-client/register`
  - Requires the captcha token in the `captchaToken` field
  - Returns success or error message

- **Verify Captcha**: `POST /b2c-client/verify-captcha`
  - Accepts `{ token: "your-captcha-token" }`
  - Returns `{ success: true/false, message: "..." }`

For any questions or issues, please contact the backend team.
