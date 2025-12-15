import jwt from 'jsonwebtoken'

export const generateAccessToken = (userId: string): string => {
  return jwt.sign({ userId }, process.env.JWT_SECRET!, {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  })
}

export const generateRefreshToken = (userId: string): string => {
  return jwt.sign({ userId }, process.env.REFRESH_TOKEN_SECRET!, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '30d',
  })
}

export const verifyRefreshToken = (token: string): { userId: string } => {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET!) as { userId: string }
}
