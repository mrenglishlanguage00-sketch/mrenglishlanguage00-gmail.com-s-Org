export interface MailerDiagnostics {
  configured: boolean;
  provider: 'resend' | 'brevo' | 'none';
  fromAddress: string;
}

export interface EmailSendResult {
  delivered: boolean;
  provider: 'resend' | 'brevo' | 'none';
  messageId?: string;
  error?: string;
}

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getMailerDiagnostics(): MailerDiagnostics {
  const resendKey = process.env.RESEND_API_KEY?.trim();
  const brevoKey = process.env.BREVO_API_KEY?.trim();
  const fromAddress = (process.env.MAIL_FROM || 'Exam Store <no-reply@examstore.app>').trim();

  if (resendKey) {
    return { configured: true, provider: 'resend', fromAddress };
  }
  if (brevoKey) {
    return { configured: true, provider: 'brevo', fromAddress };
  }
  return { configured: false, provider: 'none', fromAddress };
}

export async function sendTransactionalEmail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<EmailSendResult> {
  const diag = getMailerDiagnostics();
  const to = String(params.to || '').trim();
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { delivered: false, provider: diag.provider, error: 'Invalid recipient email address.' };
  }

  if (!diag.configured) {
    return {
      delivered: false,
      provider: 'none',
      error: 'No email provider API key (RESEND_API_KEY / BREVO_API_KEY) configured in server environment.',
    };
  }

  try {
    if (diag.provider === 'resend') {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: diag.fromAddress,
          to: [to],
          subject: params.subject,
          html: params.html,
          text: params.text,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) {
        return {
          delivered: false,
          provider: 'resend',
          error: data.message || `Resend returned HTTP ${res.status}`,
        };
      }
      return { delivered: true, provider: 'resend', messageId: data.id };
    }

    if (diag.provider === 'brevo') {
      const fromMatch = diag.fromAddress.match(/^(.+?)\s*<([^>]+)>$/);
      const sender = fromMatch
        ? { name: fromMatch[1].trim(), email: fromMatch[2].trim() }
        : { name: 'Exam Store', email: diag.fromAddress };

      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY!.trim(),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender,
          to: [{ email: to }],
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text,
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await res.json().catch(() => ({}))) as { messageId?: string; message?: string };
      if (!res.ok) {
        return {
          delivered: false,
          provider: 'brevo',
          error: data.message || `Brevo returned HTTP ${res.status}`,
        };
      }
      return { delivered: true, provider: 'brevo', messageId: data.messageId };
    }
  } catch (err) {
    return {
      delivered: false,
      provider: diag.provider,
      error: err instanceof Error ? err.message : 'Email transport request failed.',
    };
  }

  return { delivered: false, provider: 'none' };
}

export async function sendPasswordResetOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  lang?: 'ar' | 'en';
}): Promise<EmailSendResult> {
  const safeName = escapeHtml(params.fullName || 'Educator');
  const safeCode = escapeHtml(params.otpCode);
  const isAr = params.lang !== 'en';
  const subject = isAr
    ? 'Exam Store — رمز استعادة كلمة المرور'
    : 'Exam Store — Password Reset Verification Code';

  const html = `
    <div dir="${isAr ? 'rtl' : 'ltr'}" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a">
      <h2 style="margin:0 0 12px;color:#1d4ed8">${isAr ? 'استعادة كلمة المرور — Exam Store' : 'Password Reset — Exam Store'}</h2>
      <p style="font-size:14px;line-height:1.7">${isAr ? `مرحباً أ/ ${safeName}،` : `Hello ${safeName},`}</p>
      <p style="font-size:14px;line-height:1.7">${
        isAr
          ? 'تلقّينا طلباً لإعادة تعيين كلمة مرور حسابك. استخدم الرمز التالي الصالح لمدة 15 دقيقة فقط:'
          : 'We received a password reset request for your account. Enter the following 15-minute verification code:'
      }</p>
      <div style="margin:20px 0;padding:16px;text-align:center;font-size:28px;font-weight:800;letter-spacing:6px;background:#f8fafc;border:1px dashed #94a3b8;border-radius:10px;color:#0f172a">${safeCode}</div>
      <p style="font-size:12px;color:#64748b">${
        isAr
          ? 'إذا لم تطلب هذا الإجراء، يمكنك تجاهل هذه الرسالة بأمان ولن تتأثر بياناتك.'
          : 'If you did not request this, you can safely ignore this email.'
      }</p>
    </div>
  `;

  const text = isAr
    ? `مرحباً ${params.fullName}\nرمز استعادة كلمة المرور الخاص بك (صالح لمدة 15 دقيقة): ${params.otpCode}`
    : `Hello ${params.fullName}\nYour password reset code (valid for 15 minutes): ${params.otpCode}`;

  return sendTransactionalEmail({ to: params.to, subject, html, text });
}

export async function sendEmailVerificationOtpEmail(params: {
  to: string;
  fullName: string;
  otpCode: string;
  lang?: 'ar' | 'en';
}): Promise<EmailSendResult> {
  const safeName = escapeHtml(params.fullName || 'Educator');
  const safeCode = escapeHtml(params.otpCode);
  const isAr = params.lang !== 'en';
  const subject = isAr
    ? 'Exam Store — تأكيد البريد الإلكتروني'
    : 'Exam Store — Verify Your Email Address';

  const html = `
    <div dir="${isAr ? 'rtl' : 'ltr'}" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a">
      <h2 style="margin:0 0 12px;color:#1d4ed8">${isAr ? 'تأكيد البريد الإلكتروني — Exam Store' : 'Verify Your Email — Exam Store'}</h2>
      <p style="font-size:14px;line-height:1.7">${isAr ? `مرحباً أ/ ${safeName}،` : `Hello ${safeName},`}</p>
      <p style="font-size:14px;line-height:1.7">${
        isAr
          ? 'أدخل رمز التحقق التالي داخل بوابة المنصة لتأكيد ملكيتك للبريد الإلكتروني (صالح لمدة 15 دقيقة):'
          : 'Enter the following verification code to confirm ownership of your email address (valid for 15 minutes):'
      }</p>
      <div style="margin:20px 0;padding:16px;text-align:center;font-size:28px;font-weight:800;letter-spacing:6px;background:#f8fafc;border:1px dashed #94a3b8;border-radius:10px;color:#0f172a">${safeCode}</div>
    </div>
  `;

  const text = isAr
    ? `مرحباً ${params.fullName}\nرمز تأكيد البريد الإلكتروني: ${params.otpCode}`
    : `Hello ${params.fullName}\nYour email verification code: ${params.otpCode}`;

  return sendTransactionalEmail({ to: params.to, subject, html, text });
}

export async function sendAccountStatusNotificationEmail(params: {
  to: string;
  fullName: string;
  status: 'approved' | 'rejected' | 'banned' | 'pending';
  reason?: string;
  lang?: 'ar' | 'en';
}): Promise<EmailSendResult> {
  const safeName = escapeHtml(params.fullName || 'Educator');
  const safeReason = escapeHtml(params.reason || '');
  const isAr = params.lang !== 'en';

  const statusTextAr: Record<string, string> = {
    approved: 'تم قبول وتفعيل حسابك بنجاح! يمكنك الآن تسجيل الدخول واستخدام كامل أدوات المنصة.',
    rejected: 'تعذر قبول طلب التسجيل في الوقت الحالي.',
    banned: 'تم إيقاف الحساب من قبل إدارة المنصة.',
    pending: 'حسابك قيد المراجعة من قبل الإدارة.',
  };
  const statusTextEn: Record<string, string> = {
    approved: 'Your educator account has been approved and activated! You can now sign in.',
    rejected: 'Your registration application could not be approved at this time.',
    banned: 'Your account has been suspended by platform administration.',
    pending: 'Your account is currently under administrative review.',
  };

  const subject = isAr
    ? `Exam Store — تحديث حالة الحساب (${params.status === 'approved' ? 'مفعّل' : 'مراجعة'})`
    : `Exam Store — Account Status Update (${params.status})`;

  const html = `
    <div dir="${isAr ? 'rtl' : 'ltr'}" style="font-family:Segoe UI,Tahoma,Arial,sans-serif;max-width:560px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;background:#ffffff;color:#0f172a">
      <h2 style="margin:0 0 12px;color:#1d4ed8">${isAr ? 'تحديث حالة الحساب — Exam Store' : 'Account Update — Exam Store'}</h2>
      <p style="font-size:14px;line-height:1.7">${isAr ? `مرحباً أ/ ${safeName}،` : `Hello ${safeName},`}</p>
      <p style="font-size:14px;line-height:1.7">${isAr ? statusTextAr[params.status] : statusTextEn[params.status]}</p>
      ${safeReason ? `<p style="font-size:13px;padding:12px;background:#f8fafc;border-radius:8px;border:1px solid #e2e8f0"><strong>${isAr ? 'ملاحظة الإدارة:' : 'Admin Note:'}</strong> ${safeReason}</p>` : ''}
    </div>
  `;

  const text = `${isAr ? statusTextAr[params.status] : statusTextEn[params.status]}${params.reason ? `\nNote: ${params.reason}` : ''}`;
  return sendTransactionalEmail({ to: params.to, subject, html, text });
}
