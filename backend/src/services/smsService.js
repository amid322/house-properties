import axios from 'axios';

const TEXTBEE_API_KEY = process.env.TEXTBEE_API_KEY;
const TEXTBEE_DEVICE_ID = process.env.TEXTBEE_DEVICE_ID;

export function generateCode() {
  return `HH${Math.floor(100000 + Math.random() * 900000)}`;
}

export async function sendSMS(phone, code) {
  await axios.post(
    `https://api.textbee.dev/api/v1/gateway/devices/${TEXTBEE_DEVICE_ID}/send-sms`,
    {
      recipients: [phone],
      message: `Your HawassaHomes verification code is: ${code}. Expires in 10 minutes.`,
    },
    { headers: { 'x-api-key': TEXTBEE_API_KEY } }
  );
}

export function isValidCode(user, code) {
  return user?.phoneVerificationCode === code && new Date() < new Date(user.phoneVerificationExpires);
}

export function canResend(user) {
  if (!user?.lastSMSSentAt) return true;
  return (new Date() - new Date(user.lastSMSSentAt)) > 60000; // 60 seconds
}