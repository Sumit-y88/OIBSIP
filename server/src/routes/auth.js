const express = require('express');
const { z } = require('zod');
const validate = require('../middleware/validate');
const requireAuth = require('../middleware/auth');
const {
  loginLimiter,
  resendVerificationLimiter,
  passwordResetLimiter,
} = require('../middleware/rateLimit');
const authController = require('../controllers/authController');

const router = express.Router();

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one digit');

const registerSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email(),
    password: passwordSchema,
  })
  .strict();

const verifyEmailSchema = z
  .object({
    email: z.string().trim().email(),
    token: z.string().min(1),
  })
  .strict();

const emailOnlySchema = z
  .object({
    email: z.string().trim().email(),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email(),
    password: z.string().min(1),
  })
  .strict();

const resetPasswordSchema = z
  .object({
    email: z.string().trim().email(),
    token: z.string().min(1),
    password: passwordSchema,
  })
  .strict();

router.post('/register', validate({ body: registerSchema }), authController.register);
router.post('/verify-email', validate({ body: verifyEmailSchema }), authController.verifyEmail);
router.post(
  '/resend-verification',
  resendVerificationLimiter,
  validate({ body: emailOnlySchema }),
  authController.resendVerification
);
router.post('/login', loginLimiter, validate({ body: loginSchema }), authController.login);
router.post(
  '/forgot-password',
  passwordResetLimiter,
  validate({ body: emailOnlySchema }),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  passwordResetLimiter,
  validate({ body: resetPasswordSchema }),
  authController.resetPassword
);
const savedAddressSchema = z
  .object({
    fullName: z.string().trim().min(2).max(80).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number'),
    line1: z.string().trim().min(3).max(200),
    line2: z.string().trim().max(200).optional().default(''),
    city: z.string().trim().min(2).max(80),
    pincode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  })
  .strict();

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(60).optional(),
    phone: z
      .string()
      .trim()
      .regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number')
      .optional()
      .or(z.literal('')),
    savedAddress: savedAddressSchema.optional(),
  })
  .strict();

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: passwordSchema,
  })
  .strict();

router.get('/me', requireAuth, authController.getMe);
router.patch('/me', requireAuth, validate({ body: updateProfileSchema }), authController.updateMe);
router.patch(
  '/password',
  requireAuth,
  validate({ body: changePasswordSchema }),
  authController.changePassword
);

module.exports = {
  authRouter: router,
  loginSchema,
};
