const axios = require('axios');
const FormData = require('form-data');
const fs = require('fs');

async function testFileUpload() {
    console.log('=== File Upload Debug Test ===');
    
    // Test 1: Check if CDN token exists
    console.log('1. CDN Token Check:');
    console.log('CDN_TOKEN exists:', !!process.env.CDN_TOKEN);
    console.log('CDN_TOKEN length:', process.env.CDN_TOKEN?.length || 0);
    
    // Test 2: Test CDN connection directly
    console.log('\n2. Testing CDN Connection:');
    try {
        const testFormData = new FormData();
        // Create a simple test file
        testFormData.append('file', Buffer.from('test content'), {
            filename: 'test.txt',
            contentType: 'text/plain'
        });
        
        const cdnResponse = await axios.post(
            'https://cdn.jeridschool.tech/upload',
            testFormData,
            {
                headers: {
                    ...testFormData.getHeaders(),
                    'Authorization': `Bearer ${process.env.CDN_TOKEN}`
                },
                timeout: 10000
            }
        );
        
        console.log('CDN Response Status:', cdnResponse.status);
        console.log('CDN Response Data:', cdnResponse.data);
    } catch (error) {
        console.log('CDN Error:', error.message);
        if (error.response) {
            console.log('CDN Error Status:', error.response.status);
            console.log('CDN Error Data:', error.response.data);
        }
    }
    
    // Test 3: Test the authenticated endpoint with real JWT token
    console.log('\n3. Testing Authenticated File Upload:');
    const teacherToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJiYWNhN2I1MC1mMTU5LTQ2NzItODk2NC1mM2Q1Mjk1MDkzODQiLCJlbWFpbCI6InRlYWNoZXJAZ21haWwuY29tIiwicm9sZSI6IlRlYWNoZXIiLCJldGFibGlzc2VtZW50SWQiOiI4MGNhYzUwYi1kOTk2LTRkZDEtYjEyMS1iZTFhYWI0OGJhZGEiLCJpYXQiOjE3NTMwMzgyMjQsImV4cCI6MTc1MzY0MzAyNH0.VIIqn3tbmrySskqcL3BDc2gw3MviglI3lezl59LZlbg';
    
    try {
        const fileFormData = new FormData();
        fileFormData.append('file', Buffer.from('test file content for chat'), {
            filename: 'test-chat-file.txt',
            contentType: 'text/plain'
        });
        fileFormData.append('conversationId', 'test-conversation-123');
        fileFormData.append('content', 'Test message with file attachment');
        
        console.log('Sending authenticated file upload request...');
        const response = await axios.post(
            'http://localhost:3000/chat/messages/with-file',
            fileFormData,
            {
                headers: {
                    ...fileFormData.getHeaders(),
                    'Authorization': `Bearer ${teacherToken}`
                },
                timeout: 30000
            }
        );
        
        console.log('Authenticated upload response status:', response.status);
        console.log('Authenticated upload response data:', response.data);
    } catch (error) {
        console.log('Authenticated upload error:', error.message);
        if (error.response) {
            console.log('Error status:', error.response.status);
            console.log('Error data:', error.response.data);
        }
    }
    
    // Test 4: Test the development endpoint (no auth)
    console.log('\n4. Testing Development Endpoint (No Auth):');
    try {
        const devFormData = new FormData();
        devFormData.append('file', Buffer.from('test file content for dev endpoint'), {
            filename: 'test-dev-file.txt',
            contentType: 'text/plain'
        });
        
        console.log('Sending development endpoint request...');
        const devResponse = await axios.post(
            'http://localhost:3000/chat/dev/messages/with-file',
            devFormData,
            {
                headers: {
                    ...devFormData.getHeaders()
                },
                timeout: 30000
            }
        );
        
        console.log('Development endpoint response status:', devResponse.status);
        console.log('Development endpoint response data:', devResponse.data);
    } catch (error) {
        console.log('Development endpoint error:', error.message);
        if (error.response) {
            console.log('Error status:', error.response.status);
            console.log('Error data:', error.response.data);
        }
    }
}

// Load environment variables
require('dotenv').config();
testFileUpload();