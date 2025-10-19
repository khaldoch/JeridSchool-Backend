# Chat File Upload Feature

This document describes the file upload functionality added to the chat system.

## Overview

The chat system now supports file uploads including images, documents, and other file types. Users can send files along with optional text messages in conversations.

## Features

- **File Types Supported**: Images (JPEG, PNG, GIF, WebP), PDFs, Office documents (Word, Excel, PowerPoint), and text files
- **File Size Limit**: 10MB per file
- **Image Preview**: Automatic preview for image files in chat
- **Download Links**: Direct download links for all uploaded files
- **Drag & Drop**: Support for drag and drop file uploads
- **WebSocket Integration**: Real-time file message delivery

## API Endpoints

### Send Message with File

```
POST /chat/messages/with-file
Content-Type: multipart/form-data
Authorization: Bearer <jwt-token>
```

**Parameters:**

- `file` (file): The file to upload
- `conversationId` (string): UUID of the conversation
- `content` (string, optional): Optional text message to accompany the file

**Response:**

```json
{
  "id": "message-uuid",
  "content": "Optional text message",
  "fileName": "document.pdf",
  "filePath": "https://cdn.jeridschool.tech/files/c3ab275e-ed47-4364-b74f-50b40934409e.pdf",
  "fileSize": 1024000,
  "mimeType": "application/pdf",
  "messageType": "file",
  "senderId": "user-uuid",
  "conversationId": "conversation-uuid",
  "createdAt": "2024-01-01T12:00:00Z",
  "sender": {
    "id": "user-uuid",
    "firstname": "John",
    "lastname": "Doe"
  }
}
```

## Database Schema Changes

New columns added to the `message` table:

```sql
ALTER TABLE message ADD COLUMN fileName VARCHAR NULL;
ALTER TABLE message ADD COLUMN filePath VARCHAR NULL;
ALTER TABLE message ADD COLUMN fileSize INTEGER NULL;
ALTER TABLE message ADD COLUMN mimeType VARCHAR NULL;
ALTER TABLE message ADD COLUMN messageType VARCHAR DEFAULT 'text' NOT NULL;
```

## Message Types

- `text`: Regular text message
- `file`: File attachment (documents, etc.)
- `image`: Image file with preview capability

## WebSocket Events

### Sending File Messages

```javascript
socket.emit('sendMessage', {
  userId: 'user-uuid',
  content: 'Optional text message',
  conversationId: 'conversation-uuid',
  fileName: 'document.pdf',
  filePath: '/uploads/chat-files/unique-filename.pdf',
  fileSize: 1024000,
  mimeType: 'application/pdf',
  messageType: 'file',
});
```

### Receiving File Messages

```javascript
socket.on('newMessage', (message) => {
  if (message.messageType === 'file' || message.messageType === 'image') {
    // Handle file message
    console.log('File received:', message.fileName);
    console.log('Download URL:', message.filePath);
  }
});
```

## File Storage

- **Location**: CDN Server at `https://cdn.jeridschool.tech/upload`
- **Naming**: Files are renamed by the CDN server to prevent conflicts
- **Access**: Files are served directly from the CDN with full URLs
- **Benefits**:
  - Fast global delivery
  - Reduced server load
  - Better scalability
  - Automatic file optimization

## Security Features

- **File Type Validation**: Only allowed MIME types are accepted
- **File Size Limits**: 10MB maximum file size
- **Unique Naming**: Files are renamed to prevent path traversal attacks
- **Authentication**: All file uploads require valid JWT token

## Setup Instructions

1. **Install Dependencies**:

   ```bash
   npm install
   ```

2. **Create Upload Directories**:

   ```bash
   npm run setup:uploads
   ```

3. **Run Database Migration**:

   ```bash
   npm run migration:run
   ```

4. **Start the Server**:
   ```bash
   npm run start:dev
   ```

## Testing

A test page is available at `/chat-file-upload-test.html` to test the file upload functionality.

### Test Steps:

1. Open `http://localhost:3000/chat-file-upload-test.html`
2. Login with a user ID and role
3. Join a conversation using a conversation ID
4. Select or drag & drop a file
5. Optionally add a text message
6. Click "Send File" to upload

## Usage Examples

### Frontend Integration

```javascript
// Upload file via HTTP API
const formData = new FormData();
formData.append('file', selectedFile);
formData.append('conversationId', conversationId);
formData.append('content', 'Check out this document!');

const response = await fetch('/chat/messages/with-file', {
  method: 'POST',
  body: formData,
  headers: {
    Authorization: `Bearer ${jwtToken}`,
  },
});

const message = await response.json();
console.log('File uploaded:', message);
```

### Display File Messages

```javascript
function displayFileMessage(message) {
  if (message.messageType === 'image') {
    // Show image preview
    return `
      <div class="file-message">
        <img src="${message.filePath}" alt="${message.fileName}" />
        <p>${message.content}</p>
      </div>
    `;
  } else if (message.messageType === 'file') {
    // Show file download link
    return `
      <div class="file-message">
        <a href="${message.filePath}" download="${message.fileName}">
          📎 ${message.fileName} (${formatFileSize(message.fileSize)})
        </a>
        <p>${message.content}</p>
      </div>
    `;
  }
}
```

## Error Handling

Common error responses:

- `400 Bad Request`: File type not allowed or file too large
- `401 Unauthorized`: Invalid or missing JWT token
- `404 Not Found`: Conversation not found
- `403 Forbidden`: User not a participant in the conversation

## Performance Considerations

- Files are stored on your CDN server (`https://cdn.jeridschool.tech`)
- CDN provides fast global delivery and reduced server load
- Files are automatically optimized by the CDN
- Consider implementing file cleanup for deleted messages
- Add virus scanning for uploaded files in production
- Monitor CDN usage and costs

## Future Enhancements

- [ ] Cloud storage integration (AWS S3, Google Cloud Storage)
- [ ] File compression for images
- [ ] Thumbnail generation for images
- [ ] File encryption at rest
- [ ] Bulk file upload
- [ ] File sharing permissions
- [ ] File expiration/cleanup
- [ ] Virus scanning integration
