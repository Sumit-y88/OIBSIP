const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const { generateRandomToken, hashToken } = require('../utils/tokens');
const emailService = require('./emailService');

const BCRYPT_ROUNDS = 12;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;

function signAccessToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

function formatUserResponse(user) {
  const addr = user.savedAddress;
  const hasSavedAddress = Boolean(addr && (addr.line1 || addr.phone || addr.city));
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || addr?.phone || '',
    savedAddress: hasSavedAddress
      ? {
          fullName: addr.fullName || user.name,
          phone: addr.phone || user.phone || '',
          line1: addr.line1 || '',
          line2: addr.line2 || '',
          city: addr.city || '',
          pincode: addr.pincode || '',
        }
      : null,
  };
}

async function register({ name, email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'CONFLICT', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const rawToken = generateRandomToken(32);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'user',
    isEmailVerified: false,
    emailVerifyTokenHash: hashToken(rawToken),
    emailVerifyExpires: new Date(Date.now() + VERIFY_TTL_MS),
  });

  await emailService.sendVerificationEmail({
    to: user.email,
    name: user.name,
    token: rawToken,
  });

  return {
    message: 'Registration successful. Please check your email to verify your account.',
    user: formatUserResponse(user),
  };
}

async function verifyEmail({ email, token }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid or expired verification link');
  }

  if (user.isEmailVerified) {
    return { alreadyVerified: true, message: 'Email is already verified' };
  }

  const tokenHash = hashToken(token);
  if (
    !user.emailVerifyTokenHash ||
    user.emailVerifyTokenHash !== tokenHash ||
    !user.emailVerifyExpires ||
    user.emailVerifyExpires <= new Date()
  ) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid or expired verification link');
  }

  user.isEmailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyExpires = null;
  await user.save();

  return { alreadyVerified: false, message: 'Email verified successfully. You can now log in.' };
}

async function resendVerification({ email }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    return {
      message: 'If an unverified account exists for this email, a verification link has been sent.',
    };
  }

  if (user.isEmailVerified) {
    return { alreadyVerified: true, message: 'Email is already verified' };
  }

  const rawToken = generateRandomToken(32);
  user.emailVerifyTokenHash = hashToken(rawToken);
  user.emailVerifyExpires = new Date(Date.now() + VERIFY_TTL_MS);
  await user.save();

  await emailService.sendVerificationEmail({
    to: user.email,
    name: user.name,
    token: rawToken,
  });

  return {
    message: 'Verification email sent. Please check your inbox.',
  };
}

async function loginCustomer({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || user.role !== 'user') {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  if (!user.isEmailVerified) {
    throw new ApiError(403, 'EMAIL_NOT_VERIFIED', 'Please verify your email before logging in');
  }

  const token = signAccessToken(user);
  return {
    token,
    user: formatUserResponse(user),
  };
}

async function loginAdmin({ email, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || user.role !== 'admin') {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid email or password');
  }

  const token = signAccessToken(user);
  return {
    token,
    user: formatUserResponse(user),
  };
}

async function forgotPassword({ email }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (user) {
    const rawToken = generateRandomToken(32);
    user.resetTokenHash = hashToken(rawToken);
    user.resetExpires = new Date(Date.now() + RESET_TTL_MS);
    await user.save();

    await emailService.sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      token: rawToken,
    });
  }

  return {
    message: 'If an account with that email exists, a password reset link has been sent.',
  };
}

async function resetPassword({ email, token, password }) {
  const normalizedEmail = email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  const tokenHash = hashToken(token);

  if (
    !user ||
    !user.resetTokenHash ||
    user.resetTokenHash !== tokenHash ||
    !user.resetExpires ||
    user.resetExpires <= new Date()
  ) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid or expired password reset link');
  }

  user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  user.resetTokenHash = null;
  user.resetExpires = null;
  await user.save();

  return { message: 'Password has been reset successfully. You can now log in.' };
}

async function getProfile(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  return {
    user: {
      ...formatUserResponse(user),
      isEmailVerified: user.isEmailVerified,
    },
  };
}

async function updateProfile(userId, { name, phone, savedAddress }) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }
  if (typeof name === 'string' && name.trim()) {
    user.name = name.trim();
  }
  if (typeof phone === 'string') {
    user.phone = phone.trim();
  }
  if (savedAddress) {
    user.savedAddress = {
      fullName: (savedAddress.fullName || user.name).trim(),
      phone: (savedAddress.phone || user.phone || '').trim(),
      line1: (savedAddress.line1 || '').trim(),
      line2: (savedAddress.line2 || '').trim(),
      city: (savedAddress.city || '').trim(),
      pincode: (savedAddress.pincode || '').trim(),
    };
    if (savedAddress.phone) {
      user.phone = savedAddress.phone.trim();
    }
  }
  await user.save();
  return {
    user: {
      ...formatUserResponse(user),
      isEmailVerified: user.isEmailVerified,
    },
  };
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Current password is incorrect');
  }

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'New password must be different from current password');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();
  return { message: 'Password updated successfully' };
}

module.exports = {
  register,
  verifyEmail,
  resendVerification,
  loginCustomer,
  loginAdmin,
  forgotPassword,
  resetPassword,
  getProfile,
  updateProfile,
  changePassword,
};
