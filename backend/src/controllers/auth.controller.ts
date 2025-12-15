import { Request, Response } from 'express'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'
import { signupSchema, loginSchema } from '../utils/validation.utils'
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../utils/jwt.utils'
import { AuthRequest } from '../middleware/auth.middleware'

const prisma = new PrismaClient()

export const signup = async (req: Request, res: Response) => {
  try {
    const validatedData = signupSchema.parse(req.body)

    // Check if user already exists
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { email: validatedData.email },
          { username: validatedData.username },
        ],
      },
    })

    if (existingUser) {
      if (existingUser.email === validatedData.email) {
        return res.status(400).json({ error: 'Email already registered' })
      }
      return res.status(400).json({ error: 'Username already taken' })
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(validatedData.password, 10)

    // Create user
    const user = await prisma.user.create({
      data: {
        username: validatedData.username,
        email: validatedData.email,
        password: hashedPassword,
        displayName: validatedData.displayName || validatedData.username,
      },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        avatarUrl: true,
        isVerified: true,
        isPremium: true,
        createdAt: true,
      },
    })

    // Generate tokens
    const accessToken = generateAccessToken(user.id)
    const refreshToken = generateRefreshToken(user.id)

    res.status(201).json({
      user,
      accessToken,
      refreshToken,
    })
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.errors[0].message })
    }
    console.error('Signup error:', error)
    res.status(500).json({ error: 'Failed to create account' })
  }
}

export const login = async (req: Request, res: Response) => {
  try {
    const validatedData = loginSchema.parse(req.body)

    // Find user
    const user = await prisma.user.findUnique({
      where: { email: validatedData.email },
    })

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(validatedData.password, user.password)

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }

    // Generate tokens
    const accessToken = generateAccessToken(user.id)
    const refreshToken = generateRefreshToken(user.id)

    // Return user without password
    const { password, ...userWithoutPassword } = user

    res.json({
      user: userWithoutPassword,
      accessToken,
      refreshToken,
    })
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.errors[0].message })
    }
    console.error('Login error:', error)
    res.status(500).json({ error: 'Failed to login' })
  }
}

export const refreshToken = async (req: Request, res: Response) => {
  try {
    const { refreshToken } = req.body

    if (!refreshToken) {
      return res.status(401).json({ error: 'Refresh token required' })
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken)

    // Generate new access token
    const accessToken = generateAccessToken(decoded.userId)

    res.json({ accessToken })
  } catch (error) {
    res.status(403).json({ error: 'Invalid refresh token' })
  }
}

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: {
        id: true,
        username: true,
        email: true,
        displayName: true,
        bio: true,
        avatarUrl: true,
        bannerUrl: true,
        robloxId: true,
        robloxUsername: true,
        specialties: true,
        location: true,
        timezone: true,
        websiteUrl: true,
        githubUrl: true,
        isVerified: true,
        isPremium: true,
        createdAt: true,
        _count: {
          select: {
            posts: true,
            followers: true,
            following: true,
          },
        },
      },
    })

    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    res.json(user)
  } catch (error) {
    console.error('Get me error:', error)
    res.status(500).json({ error: 'Failed to fetch user' })
  }
}

export const logout = async (req: AuthRequest, res: Response) => {
  // In a production app, you'd invalidate the refresh token here
  // For now, just return success
  res.json({ message: 'Logged out successfully' })
}
