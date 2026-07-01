const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const sendEmail = async ({ to, subject, html, text }) => {
  if (!process.env.SMTP_USER) {
    console.log(`[DEV EMAIL] To: ${to} | Subject: ${subject}\n${text || html}`);
    return;
  }
  await transporter.sendMail({
    from: `"Gyan Hub" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html,
    text,
  });
};

const otpEmailTemplate = (otp, type) => ({
  subject: type === 'forgot_password' ? 'Reset Your Gyan Hub Password' : 'Verify Your Email',
  html: `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:32px;border:1px solid #e5e7eb;border-radius:12px">
      <h2 style="color:#6C63FF;margin-bottom:8px">Gyan Hub</h2>
      <p style="color:#374151">Your OTP code is:</p>
      <div style="font-size:36px;font-weight:bold;letter-spacing:8px;color:#111827;margin:24px 0;text-align:center">
        ${otp}
      </div>
      <p style="color:#6B7280;font-size:13px">This code expires in 10 minutes. Do not share it with anyone.</p>
    </div>
  `,
  text: `Your Gyan Hub OTP is: ${otp}. Valid for 10 minutes.`,
});

module.exports = { sendEmail, otpEmailTemplate };
