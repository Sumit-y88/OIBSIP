const env = require('../config/env');
const { getTransporter } = require('../config/mailer');
const { formatPaiseToRupees } = require('../utils/money');

async function sendMail({ to, subject, text, html }, { throwOnError = false } = {}) {
  try {
    const transport = getTransporter();
    const info = await transport.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
    return info;
  } catch (err) {
    console.error(`[Email] Failed to send "${subject}" to ${to}:`, err.message);
    if (throwOnError) {
      throw err;
    }
    return null;
  }
}

async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;
  const subject = 'Verify your Pizza App email';
  const text = `Hi ${name},\n\nPlease verify your email by clicking this link (valid for 24 hours):\n${verifyUrl}\n`;
  const html = `
    <p>Hi ${name},</p>
    <p>Please verify your email by clicking the link below (valid for 24 hours):</p>
    <p><a href="${verifyUrl}">Verify Email</a></p>
    <p>Or copy this URL: ${verifyUrl}</p>
  `;
  return sendMail({ to, subject, text, html });
}

async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(to)}`;
  const subject = 'Reset your Pizza App password';
  const text = `Hi ${name},\n\nReset your password using this link (valid for 1 hour):\n${resetUrl}\n\nIf you did not request this, please ignore this email.\n`;
  const html = `
    <p>Hi ${name},</p>
    <p>Reset your password using the link below (valid for 1 hour):</p>
    <p><a href="${resetUrl}">Reset Password</a></p>
    <p>If you did not request this, please ignore this email.</p>
  `;
  return sendMail({ to, subject, text, html });
}

async function sendOrderConfirmationEmail({ to, name, order }) {
  const subject = `Order Confirmed: ${order.orderNumber}`;
  const totalStr = formatPaiseToRupees(order.pricing.totalPaise);
  const text = `Hi ${name},\n\nYour order ${order.orderNumber} has been received! Total paid: ${totalStr}.\nTrack your order at ${env.CLIENT_URL}/orders/${order._id}\n`;
  const html = `
    <p>Hi ${name},</p>
    <p>Your order <strong>${order.orderNumber}</strong> has been received!</p>
    <p>Total paid: <strong>${totalStr}</strong></p>
    <p><a href="${env.CLIENT_URL}/orders/${order._id}">Track your order</a></p>
  `;
  return sendMail({ to, subject, text, html });
}

async function sendRefundNoticeEmail({ to, name, order }) {
  const subject = `Refund Issued for Order ${order.orderNumber}`;
  const totalStr = formatPaiseToRupees(order.pricing.totalPaise);
  const text = `Hi ${name},\n\nUnfortunately, one or more ingredients for your order ${order.orderNumber} went out of stock while your payment was being processed. Your order has been cancelled and a full refund of ${totalStr} has been initiated.\n`;
  const html = `
    <p>Hi ${name},</p>
    <p>Unfortunately, one or more ingredients for your order <strong>${order.orderNumber}</strong> went out of stock while your payment was being processed.</p>
    <p>Your order has been cancelled and a full refund of <strong>${totalStr}</strong> has been initiated.</p>
  `;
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
        return `<tr><td>${i.name}</td><td>${i.quantity}</td><td>${i.lowStockThreshold}</td></tr>`;
      })
      .join('');
    textLines.push('');
    htmlSections.push(`
      <h3>${category.toUpperCase()}</h3>
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;">
        <thead><tr><th>Item</th><th>Current Qty</th><th>Threshold</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    `);
  }

  textLines.push(`Manage inventory: ${inventoryUrl}`);
  const html = `
    <p>The following inventory items are below their low-stock threshold:</p>
    ${htmlSections.join('')}
    <p><a href="${inventoryUrl}">Open Admin Inventory</a></p>
  `;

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
