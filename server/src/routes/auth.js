import { Router } from 'express';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { ADMIN_EMAIL, requireAdmin } from '../middleware/auth.js';

const router = Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

router.post('/google', async (req, res) => {
  try {
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'Missing Google credential token' });
    }
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.JWT_SECRET) {
      return res.status(500).json({ error: 'Server auth environment variables are not configured' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const payload = ticket.getPayload();

    if (!payload?.email_verified || payload.email?.toLowerCase() !== ADMIN_EMAIL) {
      return res.status(403).json({
        error: `Access denied. Only ${ADMIN_EMAIL} is authorized for admin login.`,
      });
    }

    const user = {
      email: payload.email.toLowerCase(),
      name: payload.name || 'Admin',
      picture: payload.picture || '',
    };

    const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user });
  } catch (err) {
    console.error('Google OAuth verify failed:', err.message);
    return res.status(401).json({ error: 'Invalid Google sign-in token' });
  }
});

router.get('/me', requireAdmin, (req, res) => {
  res.json({ user: req.admin });
});

export default router;
