import nodemailer from 'nodemailer';

const EMAIL_USER = process.env.EMAIL_USER;
const EMAIL_PASS = process.env.EMAIL_PASS;
const FRONTEND_URL = (process.env.FRONTEND_BASE_URL || "https://hawassaproperties.app").replace(/\/$/, "");

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: EMAIL_USER,
    pass: EMAIL_PASS,
  },
});

export async function sendVerificationEmail(email, token, type = 'verify') {
  const link = type === 'verify' 
    ? `${FRONTEND_URL}/verify-email?token=${token}`
    : `${FRONTEND_URL}/reset-password?token=${token}`;

  const subject = type === 'verify' 
    ? 'Verify Your Email - HawassaHomes'
    : 'Reset Your Password - HawassaHomes';

  const title = type === 'verify'
    ? 'Welcome to HawassaHomes!'
    : 'Reset Your Password';

  const buttonText = type === 'verify'
    ? 'Verify Email'
    : 'Reset Password';

  const message = type === 'verify'
    ? 'Please verify your email address by clicking the button below:'
    : 'You requested to reset your password. Click the button below to continue:';

  const expiry = type === 'verify'
    ? '24 hours'
    : '1 hour';

  await transporter.sendMail({
    from: `"HawassaHomes" <${EMAIL_USER}>`,
    to: email,
    subject,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #00A67E;">${title}</h2>
        <p>${message}</p>
        <a href="${link}" 
           style="display: inline-block; background: #00A67E; color: white; padding: 12px 24px; 
                  text-decoration: none; border-radius: 8px; margin: 20px 0;">
          ${buttonText}
        </a>
        <p>Or copy this link: ${link}</p>
        <p>This link expires in ${expiry}.</p>
        <hr style="border: 1px solid #eee; margin: 30px 0;">
        <p style="color: #666; font-size: 12px;">
          ${type === 'verify' 
            ? "If you didn't create an account, ignore this email." 
            : "If you didn't request a password reset, ignore this email."}
        </p>
      </div>
    `,
  });
}

export function generateEmailToken() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}