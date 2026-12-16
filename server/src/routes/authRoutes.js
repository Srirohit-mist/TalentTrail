import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Notification } from '../models/Catalog.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { sendEmail } from '../services/emailService.js';
import { env } from '../config/env.js';

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email(),
  password: z.string().min(6),
  college: z.string().optional(),
  university: z.string().optional(),
  degree: z.string().optional(),
  branch: z.string().optional(),
  graduationYear: z.coerce.number().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
});

function sanitizeUser(user) {
  const obj = user.toObject ? user.toObject() : { ...user };
  delete obj.passwordHash;
  delete obj.verificationToken;
  delete obj.resetPasswordToken;
  return obj;
}

// Tells the client which login methods are really configured on this server.
router.get('/config', (_req, res) => {
  res.json({
    googleEnabled: Boolean(env.oauth.googleClientId),
    googleClientId: env.oauth.googleClientId || '',
    providers: ['password', env.oauth.googleClientId ? 'google' : null].filter(Boolean),
  });
});

router.post('/register', async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data' });
    }
    const { name, email, password, college, university, degree, branch, graduationYear, state, city } = parsed.data;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verificationToken = crypto.randomBytes(20).toString('hex');

    // No pre-filled data: the account starts empty and the user fills it in the setup steps.
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      authProvider: 'local',
      profileCompleted: false,
      onboardingStep: 1,
      college: college || '',
      university: university || '',
      degree: degree || '',
      branch: branch || '',
      graduationYear: graduationYear || undefined,
      state: state || '',
      city: city || '',
      verificationToken,
      isVerified: false,
    });

    await Notification.create({
      userId: user._id,
      title: 'Welcome to TalentTrail India',
      message: 'Complete your profile and upload your resume in Resume Lab to benchmark your ATS readiness.',
      type: 'info',
      link: '/resume-lab',
    });

    // Dispatch verification email non-blockingly so SMTP latency never blocks HTTP response
    sendEmail({
      to: user.email,
      subject: 'Verify your TalentTrail India Account',
      text: `Welcome to TalentTrail India! Your email verification code is: ${verificationToken}`,
    }).catch((err) => console.error('Background verification email error:', err));

    const token = signToken(user);
    res.status(201).json({
      token,
      user: sanitizeUser(user),
      devVerificationToken: env.nodeEnv !== 'production' ? verificationToken : undefined,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const rawPassword = String(req.body?.password || '');
    if (!cleanEmail || !rawPassword) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.status(401).json({ error: 'No account found with this email. Please check spelling or register.' });
    }
    if (!user.passwordHash) {
      return res.status(401).json({
        error: 'This account uses Google Sign-In. Please log in with Google.',
      });
    }
    const valid = await bcrypt.compare(rawPassword, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Incorrect password. Please check caps lock or trailing spaces and try again.' });
    }
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/verify-email', async (req, res) => {
  try {
    const token = String(req.body?.token || '').trim();
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    if (!token) {
      return res.status(400).json({ error: 'Verification code is required.' });
    }
    const query = cleanEmail ? { email: cleanEmail, verificationToken: token } : { verificationToken: token };
    const user = await User.findOne(query);
    if (!user) {
      return res.status(400).json({ error: 'Invalid verification code.' });
    }
    user.isVerified = true;
    user.verificationToken = '';
    await user.save();
    res.json({ message: 'Email verified successfully.', user: sanitizeUser(user) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/forgot-password', async (req, res) => {
  try {
    const cleanEmail = String(req.body?.email || '').trim().toLowerCase();
    const user = await User.findOne({ email: cleanEmail });
    if (!user) {
      return res.json({ message: 'If that email exists, a reset code has been sent.' });
    }
    const resetToken = crypto.randomBytes(16).toString('hex');
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpires = new Date(Date.now() + 3600 * 1000);
    await user.save();

    sendEmail({
      to: user.email,
      subject: 'TalentTrail India Password Reset',
      text: `Your password reset token is: ${resetToken}`,
    }).catch((err) => console.error('Background reset email error:', err));

    res.json({
      message: 'Password reset instructions sent.',
      devResetToken: env.nodeEnv !== 'production' ? resetToken : undefined,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error.message });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: 'Valid reset code and password (min 6 chars) required.' });
    }
    const user = await User.findOne({
      resetPasswordToken: token,
      resetPasswordExpires: { $gt: new Date() },
    });
    if (!user) {
      return res.status(400).json({ error: 'Reset token is invalid or expired.' });
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = '';
    user.resetPasswordExpires = undefined;
    await user.save();
    res.json({ message: 'Password updated successfully. Please sign in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Real Google Sign-In. The client sends the Google ID token (credential) from Google Identity Services.
// This server checks the token directly with Google before it creates or finds the user in MongoDB.
router.post('/google', async (req, res) => {
  try {
    const clientId = env.oauth.googleClientId;
    if (!clientId) {
      return res.status(503).json({
        error: 'Google login is not set up yet. Add GOOGLE_CLIENT_ID to server/.env, then restart the server.',
      });
    }
    const credential = String(req.body?.credential || '').trim();
    if (!credential) {
      return res.status(400).json({ error: 'Google credential is required.' });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    let info;
    try {
      const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`, {
        signal: controller.signal,
      });
      if (!resp.ok) {
        return res.status(401).json({ error: 'Google rejected this sign-in token. Please try again.' });
      }
      info = await resp.json();
    } finally {
      clearTimeout(timer);
    }

    const validIssuer = ['accounts.google.com', 'https://accounts.google.com'].includes(String(info.iss || ''));
    if (!validIssuer || String(info.aud || '') !== clientId) {
      return res.status(401).json({ error: 'Google token does not belong to this app.' });
    }
    if (String(info.email_verified) !== 'true' || !info.email) {
      return res.status(401).json({ error: 'Google account email is not verified.' });
    }

    const email = String(info.email).toLowerCase();
    let user = await User.findOne({ email });
    if (user) {
      user.googleId = String(info.sub || '');
      user.isVerified = true;
      if (info.picture) user.avatarUrl = info.picture;
      if (!user.passwordHash) user.authProvider = 'google';
      await user.save();
    } else {
      user = await User.create({
        name: info.name || email.split('@')[0],
        email,
        authProvider: 'google',
        googleId: String(info.sub || ''),
        avatarUrl: info.picture || '',
        isVerified: true,
        profileCompleted: false,
        onboardingStep: 1,
      });
      await Notification.create({
        userId: user._id,
        title: 'Welcome to TalentTrail India',
        message: 'Fill your profile setup to unlock your dashboard, then upload your resume in Resume Lab.',
        type: 'info',
        link: '/onboarding',
      });
    }
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  } catch (err) {
    console.error('Google login error:', err);
    res.status(500).json({ error: 'Google login failed. Please try again.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

export default router;
