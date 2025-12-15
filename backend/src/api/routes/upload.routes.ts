import { Router } from 'express'
import multer from 'multer'
import uploadService from '../../services/upload.service'

const router = Router()

const storage = multer.memoryStorage()
const upload = multer({ 
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
})

router.post('/image', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    const validation = uploadService.validateImageFile(req.file.mimetype, req.file.size)
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error })
    }

    const url = await uploadService.uploadImage(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype
    )

    res.json({ url })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ error: 'Failed to upload image' })
  }
})

router.post('/avatar', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    const validation = uploadService.validateImageFile(req.file.mimetype, req.file.size)
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error })
    }

    const userId = 'user-id-from-auth'

    const url = await uploadService.uploadAvatar(
      req.file.buffer,
      userId,
      req.file.mimetype
    )

    res.json({ url })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ error: 'Failed to upload avatar' })
  }
})

router.post('/banner', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' })
    }

    const validation = uploadService.validateImageFile(req.file.mimetype, req.file.size)
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error })
    }

    const userId = 'user-id-from-auth'

    const url = await uploadService.uploadBanner(
      req.file.buffer,
      userId,
      req.file.mimetype
    )

    res.json({ url })
  } catch (error) {
    console.error('Upload error:', error)
    res.status(500).json({ error: 'Failed to upload banner' })
  }
})

router.post('/presigned-url', async (req, res) => {
  try {
    const { filename, contentType } = req.body

    if (!filename || !contentType) {
      return res.status(400).json({ error: 'Filename and content type required' })
    }

    const validation = uploadService.validateImageFile(contentType, 0)
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error })
    }

    const { url, key } = await uploadService.generatePresignedUrl(filename, contentType)

    res.json({ url, key })
  } catch (error) {
    console.error('Presigned URL error:', error)
    res.status(500).json({ error: 'Failed to generate presigned URL' })
  }
})

export default router
