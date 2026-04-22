import axios from 'axios'; // Import the default object

async function sendSMS() {
  const API_KEY = 'ed210d73-1549-4241-a52a-e715fd9a53fd';
  const DEVICE_ID = '69e24abfb5cd3ce4c78e366c';

  try {
    const response = await axios.post( // Use axios.post
      `https://api.textbee.dev/api/v1/gateway/devices/${DEVICE_ID}/send-sms`,
      {
        recipients: ['+251707667257'],
        message: 'Hello! This is a test from my Final Year Project.',
      },
      {
        headers: { 'x-api-key': API_KEY }
      }
    );
    console.log('Success:', response.data);
  } catch (error) {
    // If error.response exists, log that, otherwise log the error message
    console.error('Error:', error.response ? error.response.data : error.message);
  }
}

sendSMS();