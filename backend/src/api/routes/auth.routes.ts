import { Router } from 'express'
import { signup, login, refreshToken, getMe, logout } from '../../controllers/auth.controller'
import { authenticateToken } from '../../middleware/auth.middleware'

const router = Router()

router.post('/signup', signup)
router.post('/login', login)
router.post('/refresh', refreshToken)
router.post('/logout', authenticateToken, logout)
router.get('/me', authenticateToken, getMe)

export default router
