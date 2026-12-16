import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (env.smtp.host && env.smtp.user && env.smtp.pass) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 6000,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  try {
    const tx = getTransporter();
    if (!tx) {
      console.log(`[Email Dev Preview] To: ${to} | Subject: ${subject}\n${text || html}`);
      return { delivered: false, previewMode: true };
    }
    const info = await Promise.race([
      tx.sendMail({ from: env.smtp.from, to, subject, html, text }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('SMTP timeout')), 5000)),
    ]);
    return { delivered: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email dispatch warning (non-blocking):', error.message);
    return { delivered: false, error: error.message };
  }
}
