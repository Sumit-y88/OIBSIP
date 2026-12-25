const { Resend } = require('resend');
const env = require('../config/env');
const { getTransporter } = require('../config/mailer');
const { formatPaiseToRupees } = require('../utils/money');

let resendClient = null;
function getResendClient() {
  if (!resendClient && env.RESEND_KEY) {
    resendClient = new Resend(env.RESEND_KEY);
  }
  return resendClient;
}

function parseSender(fromHeader) {
  const match = String(fromHeader || '').match(/^(.*)<([^>]+)>$/);
  if (match) {
    return {
      name: match[1].trim() || 'SliceRush',
      email: match[2].trim(),
    };
  }
  return { name: 'SliceRush', email: String(fromHeader || '').trim() };
}

async function sendMail({ to, subject, text, html }, { throwOnError = false } = {}) {
  try {
    if (env.NODE_ENV !== 'test' && env.BREVO_API_KEY) {
      const sender = parseSender(env.EMAIL_FROM);
      const recipients = (Array.isArray(to) ? to : [to]).map((email) => ({ email }));
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          accept: 'application/json',
          'content-type': 'application/json',
          'api-key': env.BREVO_API_KEY,
        },
        body: JSON.stringify({
          sender,
          to: recipients,
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || `Brevo API error (${response.status})`);
      }
      console.log(`[Email:Brevo] Sent "${subject}" to ${to} (id: ${data.messageId || 'ok'})`);
      return data;
    }

    const useSmtp = Boolean(env.SMTP_USER && env.SMTP_PASS);

    if (!useSmtp && env.NODE_ENV !== 'test' && env.RESEND_KEY) {
      const resend = getResendClient();
      const fromAddress = env.EMAIL_FROM.includes('.test')
        ? 'SliceRush <onboarding@resend.dev>'
        : env.EMAIL_FROM;

      const { data, error } = await resend.emails.send({
        from: fromAddress,
        to: Array.isArray(to) ? to : [to],
        subject,
        html,
        text,
      });

      if (error) {
        throw new Error(error.message || JSON.stringify(error));
      }
      console.log(`[Email:Resend] Sent "${subject}" to ${to} (id: ${data?.id})`);
      return data;
    }

    const transport = getTransporter();
    const info = await transport.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    if (env.NODE_ENV !== 'test') {
      console.log(`[Email:SMTP] Sent "${subject}" to ${to} (id: ${info?.messageId || 'ok'})`);
    }
    return info;
  } catch (err) {
    console.error(`[Email] Failed to send "${subject}" to ${to}:`, err.message);
    if (throwOnError) {
      throw err;
    }
    return null;
  }
}

function renderEmailLayout({ title, subtitle, bodyHtml, ctaLabel, ctaUrl, footerNote }) {
  const ctaBlock =
    ctaLabel && ctaUrl
      ? `
      <table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;">
        <tr>
          <td style="border-radius:10px;background-color:#c82d1d;">
            <a href="${ctaUrl}" target="_blank" style="display:inline-block;padding:13px 26px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">
              ${ctaLabel}
            </a>
          </td>
        </tr>
      </table>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#fdf6ec;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1a1716;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fdf6ec;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background-color:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #f2e2c9;box-shadow:0 4px 16px rgba(26,23,22,0.06);">
          <tr>
            <td style="background-color:#1a1716;padding:22px 28px;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="width:36px;height:36px;border-radius:50%;background-color:#c82d1d;color:#ffffff;font-weight:800;font-size:14px;text-align:center;line-height:36px;">
                    CE
                  </td>
                  <td style="padding-left:12px;color:#fffdf9;font-size:18px;font-weight:700;letter-spacing:-0.2px;">
                    Crust &amp; Ember
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h1 style="margin:0 0 6px;font-size:22px;font-weight:800;color:#1a1716;">${title}</h1>
              ${subtitle ? `<p style="margin:0 0 20px;font-size:14px;color:#78716c;">${subtitle}</p>` : '<div style="height:12px;"></div>'}
              <div style="font-size:15px;line-height:1.6;color:#292524;">
                ${bodyHtml}
              </div>
              ${ctaBlock}
              ${footerNote ? `<p style="margin:20px 0 0;padding-top:16px;border-top:1px solid #f5ebe0;font-size:12px;line-height:1.5;color:#78716c;">${footerNote}</p>` : ''}
            </td>
          </tr>
          <tr>
            <td style="background-color:#faf5ee;padding:16px 28px;font-size:12px;color:#78716c;text-align:center;">
              Crust &amp; Ember Artisan Pizza · Freshly baked to order
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;
  const subject = 'Verify your Crust & Ember email';
  const text = `Hi ${name},\n\nPlease verify your email by clicking this link (valid for 24 hours):\n${verifyUrl}\n`;
  const html = renderEmailLayout({
    title: 'Confirm your email address',
    subtitle: 'One quick step before your first slice',
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${name}</strong>,</p>
      <p style="margin:0;">Welcome to <strong>Crust &amp; Ember</strong>! Click the button below to verify your email address and activate your account.</p>
    `,
    ctaLabel: 'Verify Email Address',
    ctaUrl: verifyUrl,
    footerNote: `This link expires in 24 hours. If the button doesn't work, copy and paste this URL into your browser:<br/><a href="${verifyUrl}" style="color:#c82d1d;word-break:break-all;">${verifyUrl}</a>`,
  });
  return sendMail({ to, subject, text, html });
}

async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;
  const subject = 'Reset your Crust & Ember password';
  const text = `Hi ${name},\n\nReset your password using this link (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n`;
  const html = renderEmailLayout({
    title: 'Reset your password',
    subtitle: 'Single-use link valid for 1 hour',
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${name}</strong>,</p>
      <p style="margin:0;">We received a request to reset your Crust &amp; Ember password. Click the button below to choose a new one.</p>
    `,
    ctaLabel: 'Reset Password',
    ctaUrl: resetUrl,
    footerNote: `If you didn't request a password reset, you can safely ignore this email. Or copy this link:<br/><a href="${resetUrl}" style="color:#c82d1d;word-break:break-all;">${resetUrl}</a>`,
  });
  return sendMail({ to, subject, text, html });
}

async function sendOrderConfirmationEmail({ to, name, order }) {
  const subject = `Order Confirmed: ${order.orderNumber}`;
  const totalStr = formatPaiseToRupees(order.pricing.totalPaise);
  const trackUrl = `${env.CLIENT_URL}/orders/${order._id}`;
  const text = `Hi ${name},\n\nYour order ${order.orderNumber} has been received! Total paid: ${totalStr}.\nTrack your order at ${trackUrl}\n`;
  const html = renderEmailLayout({
    title: 'Order Confirmed!',
    subtitle: `Order ${order.orderNumber}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${name}</strong>,</p>
      <p style="margin:0 0 16px;">Thank you for your order! Our kitchen has received it and will fire up the oven shortly.</p>
      <div style="background-color:#fdf6ec;border:1px solid #f2e2c9;border-radius:10px;padding:14px 16px;">
        <p style="margin:0 0 4px;font-size:13px;color:#78716c;">Order Number</p>
        <p style="margin:0 0 10px;font-size:16px;font-weight:700;color:#1a1716;">${order.orderNumber}</p>
        <p style="margin:0 0 4px;font-size:13px;color:#78716c;">Total Paid</p>
        <p style="margin:0;font-size:18px;font-weight:800;color:#c82d1d;">${totalStr}</p>
      </div>
    `,
    ctaLabel: 'Track Order Live',
    ctaUrl: trackUrl,
  });
  return sendMail({ to, subject, text, html });
}

async function sendRefundNoticeEmail({ to, name, order }) {
  const subject = `Refund Issued for Order ${order.orderNumber}`;
  const totalStr = formatPaiseToRupees(order.pricing.totalPaise);
  const text = `Hi ${name},\n\nUnfortunately, one or more ingredients for your order ${order.orderNumber} went out of stock while your payment was being processed. Your order has been cancelled and a full refund of ${totalStr} has been initiated.\n`;
  const html = renderEmailLayout({
    title: 'Order Cancelled & Refund Initiated',
    subtitle: `Order ${order.orderNumber}`,
    bodyHtml: `
      <p style="margin:0 0 12px;">Hi <strong>${name}</strong>,</p>
      <p style="margin:0 0 12px;">Unfortunately, one or more ingredients for your order <strong>${order.orderNumber}</strong> went out of stock while your payment was being processed.</p>
      <p style="margin:0;">Your order has been cancelled and a full refund of <strong>${totalStr}</strong> has been initiated back to your original payment method.</p>
    `,
  });
  return sendMail({ to, subject, text, html });
}

async function sendLowStockAlertEmail({ to, items }) {
  const subject = `[Pizza Admin] Low stock alert: ${items.length} item(s) below threshold`;
  const inventoryUrl = `${env.CLIENT_URL}/admin/inventory`;

  const grouped = items.reduce((acc, item) => {
    acc[item.category] = acc[item.category] || [];
    acc[item.category].push(item);
    return acc;
  }, {});

  const textLines = ['The following inventory items are below their low-stock threshold:', ''];
  const htmlSections = [];

  for (const [category, catItems] of Object.entries(grouped)) {
    textLines.push(`Category: ${category.toUpperCase()}`);
    const rows = catItems
      .map((i) => {
        textLines.push(`  - ${i.name}: ${i.quantity} (threshold: ${i.lowStockThreshold})`);
        return `
          <tr>
            <td style="padding:8px 12px;border-bottom:1px solid #e7e5e4;font-weight:600;">${i.name}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #e7e5e4;color:#c82d1d;font-weight:700;">${i.quantity}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #e7e5e4;color:#57534e;">${i.lowStockThreshold}</td>
          </tr>`;
      })
      .join('');
    textLines.push('');
    htmlSections.push(`
      <h3 style="margin:18px 0 8px;font-size:13px;letter-spacing:0.5px;text-transform:uppercase;color:#78716c;">${category}</h3>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e7e5e4;border-radius:8px;overflow:hidden;font-size:14px;">
        <thead>
          <tr style="background-color:#faf5ee;text-align:left;font-size:12px;color:#57534e;">
            <th style="padding:8px 12px;">Item</th>
            <th style="padding:8px 12px;">Current Qty</th>
            <th style="padding:8px 12px;">Threshold</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `);
  }

  textLines.push(`Manage inventory: ${inventoryUrl}`);
  const html = renderEmailLayout({
    title: 'Low Stock Alert',
    subtitle: `${items.length} ingredient(s) below threshold`,
    bodyHtml: `
      <p style="margin:0 0 12px;">The following active ingredients have dropped below their configured low-stock threshold:</p>
      ${htmlSections.join('')}
    `,
    ctaLabel: 'Open Admin Inventory',
    ctaUrl: inventoryUrl,
  });

  return sendMail(
    { to, subject, text: textLines.join('\n'), html },
    { throwOnError: true }
  );
}

module.exports = {
  sendMail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendOrderConfirmationEmail,
  sendRefundNoticeEmail,
  sendLowStockAlertEmail,
};
