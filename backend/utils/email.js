const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false,
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

exports.sendOTPEmail = async (email, name, otp) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM || 'CommunityHub <noreply@communityhub.com>',
    to: email,
    subject: 'Verify Your CommunityHub Account - OTP',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:32px;border-radius:12px;">
        <div style="text-align:center;margin-bottom:32px;">
          <h1 style="color:#1e40af;font-size:28px;margin:0;">CommunityHub</h1>
          <p style="color:#64748b;margin:4px 0;">Smart Community Operating System</p>
        </div>
        <div style="background:#fff;border-radius:8px;padding:32px;box-shadow:0 1px 3px rgba(0,0,0,.1);">
          <h2 style="color:#1e293b;margin-top:0;">Hello, ${name}!</h2>
          <p style="color:#475569;">Your OTP for account verification is:</p>
          <div style="text-align:center;margin:24px 0;">
            <span style="font-size:40px;font-weight:700;letter-spacing:12px;color:#1e40af;background:#eff6ff;padding:16px 32px;border-radius:8px;display:inline-block;">${otp}</span>
          </div>
          <p style="color:#475569;">This OTP expires in <strong>10 minutes</strong>. Do not share it with anyone.</p>
        </div>
        <p style="text-align:center;color:#94a3b8;font-size:12px;margin-top:24px;">© 2024 CommunityHub. All rights reserved.</p>
      </div>
    `
  };
  await transporter.sendMail(mailOptions);
};

exports.generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();
