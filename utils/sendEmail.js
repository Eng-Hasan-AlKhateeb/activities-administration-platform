const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const sendEmail = async ({ to, subject, heading, body }) => {
  await transporter.sendMail({
    from: `"منصة إدارة الأنشطة والفعاليات" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html: `
    <div style="direction: rtl; font-family: 'Arial', sans-serif; background-color: #f9f9f9; padding: 20px;">
      <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 8px; padding: 30px; box-shadow: 0 0 10px rgba(0,0,0,0.1);">
        <h2 style="color: #2e7d32;">${heading}</h2>
        <p style="font-size: 16px; color: #333;">${body}</p>
        <p style="margin-top: 40px; font-size: 12px; color: #aaa;">منصة إدارة الأنشطة والفعاليات</p>
      </div>
    </div>
  `,
  });
};

module.exports = sendEmail;
