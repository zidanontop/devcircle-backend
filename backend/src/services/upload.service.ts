import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import crypto from 'crypto'

const s3Client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY || '',
  },
})

const BUCKET_NAME = process.env.R2_BUCKET_NAME || 'devblox-images'
const PUBLIC_URL = process.env.R2_PUBLIC_URL || ''

export class UploadService {
  async uploadImage(file: Buffer, filename: string, contentType: string): Promise<string> {
    const fileExtension = filename.split('.').pop()
    const uniqueFilename = `${crypto.randomUUID()}.${fileExtension}`
    const key = `uploads/${uniqueFilename}`

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: file,
      ContentType: contentType,
    })

    await s3Client.send(command)

    return `${PUBLIC_URL}/${key}`
  }

  async uploadAvatar(file: Buffer, userId: string, contentType: string): Promise<string> {
    const fileExtension = contentType.split('/')[1]
    const key = `avatars/${userId}.${fileExtension}`

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: file,
      ContentType: contentType,
    })

    await s3Client.send(command)

    return `${PUBLIC_URL}/${key}`
  }

  async uploadBanner(file: Buffer, userId: string, contentType: string): Promise<string> {
    const fileExtension = contentType.split('/')[1]
    const key = `banners/${userId}.${fileExtension}`

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      Body: file,
      ContentType: contentType,
    })

    await s3Client.send(command)

    return `${PUBLIC_URL}/${key}`
  }

  async deleteImage(url: string): Promise<void> {
    const key = url.replace(`${PUBLIC_URL}/`, '')

    const command = new DeleteObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
    })

    await s3Client.send(command)
  }

  async generatePresignedUrl(filename: string, contentType: string): Promise<{ url: string; key: string }> {
    const fileExtension = filename.split('.').pop()
    const uniqueFilename = `${crypto.randomUUID()}.${fileExtension}`
    const key = `uploads/${uniqueFilename}`

    const command = new PutObjectCommand({
      Bucket: BUCKET_NAME,
      Key: key,
      ContentType: contentType,
    })

    const url = await getSignedUrl(s3Client, command, { expiresIn: 3600 })

    return { url, key }
  }

  validateImageFile(mimetype: string, size: number): { valid: boolean; error?: string } {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
    const maxSize = 10 * 1024 * 1024

    if (!allowedTypes.includes(mimetype)) {
      return { valid: false, error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.' }
    }

    if (size > maxSize) {
      return { valid: false, error: 'File too large. Maximum size is 10MB.' }
    }

    return { valid: true }
  }
}

export default new UploadService()
