const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const emailService = require('../src/services/emailService');

jest.spyOn(emailService, 'sendVerificationEmail').mockResolvedValue({});
jest.spyOn(emailService, 'sendPasswordResetEmail').mockResolvedValue({});

const app = createApp();

describe('Auth & RBAC (FR-U-01 to FR-U-04, FR-A-01)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('registers a customer, blocks unverified login, verifies email (idempotent), and logs in', async () => {
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Customer',
      email: 'alice@example.com',
      password: 'Password1',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('user');
    expect(emailService.sendVerificationEmail).toHaveBeenCalledTimes(1);

    const verifyToken = emailService.sendVerificationEmail.mock.calls[0][0].token;

    // Duplicate email -> 409
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alice Two',
      email: 'alice@example.com',
      password: 'Password1',
    });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe('CONFLICT');

    // Unverified login -> 403 EMAIL_NOT_VERIFIED
    const unverifiedRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password1',
    });
    expect(unverifiedRes.status).toBe(403);
    expect(unverifiedRes.body.code).toBe('EMAIL_NOT_VERIFIED');

    // Verify email -> 200
    const verifyRes = await request(app).post('/api/auth/verify-email').send({
      email: 'alice@example.com',
      token: verifyToken,
    });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.alreadyVerified).toBe(false);

    // Second verify -> 200 alreadyVerified
    const verifyRes2 = await request(app).post('/api/auth/verify-email').send({
      email: 'alice@example.com',
      token: verifyToken,
    });
    expect(verifyRes2.status).toBe(200);
    expect(verifyRes2.body.alreadyVerified).toBe(true);

    // Login -> 200 + JWT
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password1',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.token).toBeTruthy();
    expect(loginRes.body.user.role).toBe('user');

    // GET /api/auth/me
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${loginRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('alice@example.com');
  });

  it('rejects role injection on registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Hacker',
      email: 'hacker@example.com',
      password: 'Password1',
      role: 'admin',
    });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('handles forgot-password and single-use reset-password', async () => {
    const passwordHash = await bcrypt.hash('OldPass123', 12);
    await User.create({
      name: 'Bob',
      email: 'bob@example.com',
      passwordHash,
      role: 'user',
      isEmailVerified: true,
    });

    // Unknown email still returns 200
    const unknownRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'nobody@example.com' });
    expect(unknownRes.status).toBe(200);

    // Known email sends reset token
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'bob@example.com' });
    expect(forgotRes.status).toBe(200);
    expect(emailService.sendPasswordResetEmail).toHaveBeenCalledTimes(1);

    const resetToken = emailService.sendPasswordResetEmail.mock.calls[0][0].token;

    // Reset password
    const resetRes = await request(app).post('/api/auth/reset-password').send({
      email: 'bob@example.com',
      token: resetToken,
      password: 'NewPass123',
    });
    expect(resetRes.status).toBe(200);

    // Token reuse rejected
    const reuseRes = await request(app).post('/api/auth/reset-password').send({
      email: 'bob@example.com',
      token: resetToken,
      password: 'AnotherPass123',
    });
    expect(reuseRes.status).toBe(400);

    // Old password fails
    const oldLogin = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'OldPass123',
    });
    expect(oldLogin.status).toBe(401);

    // New password succeeds
    const newLogin = await request(app).post('/api/auth/login').send({
      email: 'bob@example.com',
      password: 'NewPass123',
    });
    expect(newLogin.status).toBe(200);
  });

  it('isolates admin login and customer login', async () => {
    const passwordHash = await bcrypt.hash('AdminPass123', 12);
    await User.create({
      name: 'Admin',
      email: 'admin@pizzaapp.test',
      passwordHash,
      role: 'admin',
      isEmailVerified: true,
    });
    await User.create({
      name: 'Customer',
      email: 'cust@example.com',
      passwordHash,
      role: 'user',
      isEmailVerified: true,
    });

    // Admin cannot log in via customer endpoint
    const adminOnUser = await request(app).post('/api/auth/login').send({
      email: 'admin@pizzaapp.test',
      password: 'AdminPass123',
    });
    expect(adminOnUser.status).toBe(401);

    // Customer cannot log in via admin endpoint
    const custOnAdmin = await request(app).post('/api/admin/auth/login').send({
      email: 'cust@example.com',
      password: 'AdminPass123',
    });
    expect(custOnAdmin.status).toBe(401);

    // Admin logs in via admin endpoint
    const adminLogin = await request(app).post('/api/admin/auth/login').send({
      email: 'admin@pizzaapp.test',
      password: 'AdminPass123',
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe('admin');
  });
});
