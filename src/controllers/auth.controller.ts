import { Request, Response } from 'express';
import crypto from 'crypto';
import { User } from '../models/user.model';
import { RefreshToken } from '../models/refreshToken.model';
import { hashPassword, comparePassword } from '../utils/hash';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  TokenPayload,
} from '../utils/jwt';
import { env } from '../config/env';

// Persist a refresh token (hashed) and return a fresh token pair.
const issueTokens = async (payload: TokenPayload) => {
  const accessToken = generateAccessToken(payload);
  const refreshToken = generateRefreshToken(payload);

  const hashed = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const expiresAt = new Date(
    Date.now() + parseExpiryToMs(env.refreshTokenExpiresIn),
  );

  await RefreshToken.create({ token: hashed, userId: payload.userId, expiresAt });

  return { accessToken, refreshToken };
};

// Best-effort conversion of "7d" / "60s" strings to milliseconds for DB TTL.
const parseExpiryToMs = (value: string): number => {
  const match = /^(\d+)\s*(s|m|h|d)$/.exec(value.trim());
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const amount = Number(match[1]);
  const unit = match[2];
  const mult: Record<string, number> = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * mult[unit];
};

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password, name } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ message: 'User already exists' });
      return;
    }

    const hashed = await hashPassword(password);
    const user = await User.create({ email, password: hashed, name });

    const tokens = await issueTokens({ userId: user.id, email: user.email });

    res.status(201).json({
      message: 'User registered',
      user: { id: user.id, email: user.email, name: user.name },
      ...tokens,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      res.status(400).json({ message: 'Email and password are required' });
      return;
    }

    const user = await User.findOne({ email });
    if (!user || !(await comparePassword(password, user.password))) {
      res.status(401).json({ message: 'Invalid credentials' });
      return;
    }

    const tokens = await issueTokens({ userId: user.id, email: user.email });

    res.json({ message: 'Logged in', ...tokens });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const refreshToken = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      res.status(400).json({ message: 'Refresh token is required' });
      return;
    }

    let payload: TokenPayload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      res.status(403).json({ message: 'Invalid or expired refresh token' });
      return;
    }

    // Ensure the refresh token has not been revoked / already used.
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const stored = await RefreshToken.findOne({ token: hashed });
    if (!stored) {
      res.status(403).json({ message: 'Refresh token not recognized (possible reuse)' });
      return;
    }

    // Token rotation: revoke the old refresh token, issue a brand new pair.
    await RefreshToken.deleteOne({ _id: stored._id });
    const tokens = await issueTokens({ userId: payload.userId, email: payload.email });

    res.json({ message: 'Token refreshed', ...tokens });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};

export const logout = async (req: Request, res: Response): Promise<void> => {
  try {
    const { refreshToken: token } = req.body;
    if (token) {
      const hashed = crypto.createHash('sha256').update(token).digest('hex');
      await RefreshToken.deleteOne({ token: hashed });
    }
    res.json({ message: 'Logged out' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
};
