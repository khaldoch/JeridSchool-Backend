const fs = require('fs');
const path = require('path');

// Create upload directories
const uploadDirs = [
  'uploads',
  'uploads/avatars',
  'uploads/chat-files',
];

uploadDirs.forEach(dir => {
  const fullPath = path.join(process.cwd(), dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
    console.log(`Created directory: ${fullPath}`);
  } else {
    console.log(`Directory already exists: ${fullPath}`);
  }
});

console.log('Upload directories setup complete!');