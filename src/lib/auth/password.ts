import bcrypt from 'bcryptjs';
import crypto, { randomBytes } from 'crypto';

export const BCRYPT_ROUNDS = 12; // keep in sync with scripts/create-admin.ts

export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);
export const hashToken = (token: string) => crypto.createHash('sha256').update(token).digest('hex');
export const generateToken = () => randomBytes(32).toString('base64url');
