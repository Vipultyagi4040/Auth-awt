import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';

export interface TokenPayload {
  userId: string;
  email: string;
}

export const generateAccessToken = (payload: TokenPayload): string => {
  return jwt.sign(payload, env.accessTokenSecret, {
    expiresIn: env.accessTokenExpiresIn,
  } as SignOptions);
};

export const generateRefreshToken = (payload: TokenPayload): string => {
  // jti guarantees every refresh token is unique, even when issued in the
  // same second for the same user (otherwise the stored hash would collide
  // on the unique index during rotation).
  const jti = crypto.randomUUID();
  return jwt.sign({ ...payload, jti }, env.refreshTokenSecret, {
    expiresIn: env.refreshTokenExpiresIn,
  } as SignOptions);
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.accessTokenSecret) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, env.refreshTokenSecret) as TokenPayload;
};
