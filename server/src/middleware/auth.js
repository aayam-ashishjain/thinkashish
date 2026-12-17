import jwt from 'jsonwebtoken';

export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'ashishjain76@gmail.com').toLowerCase();

export function requireAdmin(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (!decoded?.email || decoded.email.toLowerCase() !== ADMIN_EMAIL) {
      return res.status(403).json({ error: 'Forbidden: unauthorized account' });
    }
    req.admin = decoded;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session' });
  }
}
