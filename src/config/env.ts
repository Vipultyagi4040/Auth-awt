import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT) || 3000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/auth-jwt',
  accessTokenSecret: process.env.ACCESS_TOKEN_SECRET || 'access_secret',
  refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET || 'refresh_secret',
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '60s',
  refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '7d',
};
