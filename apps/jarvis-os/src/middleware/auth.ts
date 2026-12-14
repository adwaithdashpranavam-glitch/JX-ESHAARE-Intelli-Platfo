import { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { DecodedIdToken } from 'firebase-admin/auth';

export const SOVEREIGN_MASTER_EMAIL = 'adwaithdashuae@gmail.com';
export const SOVEREIGN_AUTHORIZED_EMAILS = [
  'adwaithdashuae@gmail.com',
  'muhammadshefin64@gmail.com'
];

export function isSovereignEmail(email?: string | null): boolean {
  if (!email) return false;
  return SOVEREIGN_AUTHORIZED_EMAILS.includes(email.trim().toLowerCase());
}

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  isMaster?: boolean;
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized: Missing token' });
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    req.isMaster = isSovereignEmail(decodedToken.email);
    next();
  } catch (error) {
    console.error('Error verifying Firebase ID token:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};

export const requireSovereignMaster = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split('Bearer ')[1];
  try {
    const decodedToken = await adminAuth.verifyIdToken(token);
    req.user = decodedToken;
    const userEmail = decodedToken.email?.trim().toLowerCase();
    if (!isSovereignEmail(userEmail)) {
      return res.status(403).json({
        error: `Permission Denied: Root sovereign authority is reserved for ${SOVEREIGN_MASTER_EMAIL}. User ${userEmail || 'unknown'} has observer access only.`,
        isMaster: false
      });
    }
    req.isMaster = true;
    next();
  } catch (error) {
    console.error('Error verifying master authorization:', error);
    return res.status(401).json({ error: 'Unauthorized: Invalid token' });
  }
};
