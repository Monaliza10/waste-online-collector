import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const { to, subject, text, html } = await req.json();

  if (!to || !subject || (!text && !html)) {
    return NextResponse.json(
      { success: false, error: 'Missing required fields: to, subject, and text or html.' },
      { status: 400 }
    );
  }

  const smtpUser = (process.env.SMTP_USER || '').trim();
  const smtpPass = (process.env.SMTP_PASS || '').trim();
  const smtpFrom = (process.env.SMTP_FROM || smtpUser).trim();
  const smtpHost = (process.env.SMTP_HOST || '').trim() || (smtpUser.endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
  const smtpPort = Number(process.env.SMTP_PORT || (smtpHost === 'smtp.gmail.com' ? 587 : 0));
  const smtpSecure = process.env.SMTP_SECURE === 'true';

  if (!smtpUser || !smtpPass || !smtpHost || !smtpPort) {
    return NextResponse.json(
      {
        success: false,
        error: 'SMTP is not fully configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and SMTP_FROM in .env.local.',
      },
      { status: 500 }
    );
  }

  if (smtpUser === 'your@email.com' || smtpPass === 'yourpassword') {
    return NextResponse.json(
      {
        success: false,
        error: 'SMTP credentials are placeholders. Replace SMTP_USER and SMTP_PASS with real provider credentials.',
      },
      { status: 500 }
    );
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpSecure,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  try {
    await transporter.sendMail({
      from: smtpFrom,
      to,
      subject,
      text,
      html,
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: (error as Error).message }, { status: 500 });
  }
}
