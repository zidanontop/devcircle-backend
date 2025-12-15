import { Response } from 'express'
import { PrismaClient } from '@prisma/client'
import { AuthRequest } from '../middleware/auth.middleware'
import { z } from 'zod'

const prisma = new PrismaClient()

const createPostSchema = z.object({
  content: z.string().min(1).max(5000),
  postType: z.enum(['text', 'showcase', 'question', 'tutorial', 'hiring']),
  category: z.string().optional(),
  mediaUrls: z.array(z.string()).optional(),
  codeSnippet: z.string().optional(),
  codeLanguage: z.string().optional(),
})

export const createPost = async (req: AuthRequest, res: Response) => {
  try {
    const validatedData = createPostSchema.parse(req.body)

    const post = await prisma.post.create({
      data: {
        userId: req.userId!,
        content: validatedData.content,
        postType: validatedData.postType,
        category: validatedData.category || validatedData.postType,
        mediaUrls: validatedData.mediaUrls || [],
        codeSnippet: validatedData.codeSnippet,
        codeLanguage: validatedData.codeLanguage,
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            isVerified: true,
          },
        },
      },
    })

    res.status(201).json(post)
  } catch (error: any) {
    if (error.name === 'ZodError') {
      return res.status(400).json({ error: error.errors[0].message })
    }
    console.error('Create post error:', error)
    res.status(500).json({ error: 'Failed to create post' })
  }
}

export const getFeed = async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 20
    const skip = (page - 1) * limit

    const posts = await prisma.post.findMany({
      take: limit,
      skip,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            isVerified: true,
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
    })

    // Transform to include like/comment counts
    const transformedPosts = posts.map(post => ({
      ...post,
      likeCount: post._count.likes,
      commentCount: post._count.comments,
    }))

    res.json(transformedPosts)
  } catch (error) {
    console.error('Get feed error:', error)
    res.status(500).json({ error: 'Failed to fetch feed' })
  }
}

export const getPost = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
            isVerified: true,
          },
        },
        comments: {
          include: {
            user: {
              select: {
                id: true,
                username: true,
                displayName: true,
                avatarUrl: true,
                isVerified: true,
              },
            },
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
        _count: {
          select: {
            likes: true,
            comments: true,
          },
        },
      },
    })

    if (!post) {
      return res.status(404).json({ error: 'Post not found' })
    }

    res.json(post)
  } catch (error) {
    console.error('Get post error:', error)
    res.status(500).json({ error: 'Failed to fetch post' })
  }
}

export const likePost = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    // Check if already liked
    const existingLike = await prisma.like.findUnique({
      where: {
        userId_postId: {
          userId: req.userId!,
          postId: id,
        },
      },
    })

    if (existingLike) {
      // Unlike
      await prisma.like.delete({
        where: { id: existingLike.id },
      })
      
      await prisma.post.update({
        where: { id },
        data: { likeCount: { decrement: 1 } },
      })

      return res.json({ liked: false })
    }

    // Like
    await prisma.like.create({
      data: {
        userId: req.userId!,
        postId: id,
      },
    })

    await prisma.post.update({
      where: { id },
      data: { likeCount: { increment: 1 } },
    })

    res.json({ liked: true })
  } catch (error) {
    console.error('Like post error:', error)
    res.status(500).json({ error: 'Failed to like post' })
  }
}

export const deletePost = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params

    const post = await prisma.post.findUnique({
      where: { id },
    })

    if (!post) {
      return res.status(404).json({ error: 'Post not found' })
    }

    if (post.userId !== req.userId) {
      return res.status(403).json({ error: 'Not authorized to delete this post' })
    }

    await prisma.post.delete({
      where: { id },
    })

    res.json({ message: 'Post deleted successfully' })
  } catch (error) {
    console.error('Delete post error:', error)
    res.status(500).json({ error: 'Failed to delete post' })
  }
}
