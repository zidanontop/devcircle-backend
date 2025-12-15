import { Router } from 'express'
import { createPost, getFeed, getPost, likePost, deletePost } from '../../controllers/post.controller'
import { authenticateToken, optionalAuth } from '../../middleware/auth.middleware'

const router = Router()

router.post('/', authenticateToken, createPost)
router.get('/feed', optionalAuth, getFeed)
router.get('/:id', optionalAuth, getPost)
router.post('/:id/like', authenticateToken, likePost)
router.delete('/:id', authenticateToken, deletePost)

export default router
