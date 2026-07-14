import multer from 'multer';
import streamifier from 'streamifier';
import { Request } from 'express';
import { cloudinary, cloudinaryConfigured } from '../config/cloudinary';
import { ApiError } from '../utils/apiResponse';

/** In-memory multer storage — files never touch disk; buffer is streamed straight to Cloudinary. */
export const memoryUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      cb(new ApiError(400, 'Only image uploads are allowed', 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

function uploadBufferToCloudinary(buffer: Buffer, folder: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: 'image' },
      (error, result) => {
        if (error || !result) {
          reject(error ?? new Error('Cloudinary upload failed with no result'));
          return;
        }
        resolve(result.secure_url);
      },
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

/**
 * Resolves the final image URL for an upload-style request:
 *  - If Cloudinary is configured and a file was uploaded (via memoryUpload), uploads it.
 *  - Otherwise falls back to a plain `imageUrl` string in the request body (dev/no-credentials mode).
 */
export async function resolveUploadedUrl(
  req: Request & { file?: Express.Multer.File },
  folder = 'spin-and-snap',
): Promise<string> {
  if (cloudinaryConfigured && req.file) {
    return uploadBufferToCloudinary(req.file.buffer, folder);
  }

  const imageUrl = (req.body as { imageUrl?: string }).imageUrl;
  if (imageUrl && typeof imageUrl === 'string') {
    return imageUrl;
  }

  if (req.file && !cloudinaryConfigured) {
    throw ApiError.badRequest(
      'Cloudinary is not configured on this server. Send `imageUrl` in the request body instead of a file upload.',
      'CLOUDINARY_NOT_CONFIGURED',
    );
  }

  throw ApiError.badRequest('No image provided (expected a file upload or an `imageUrl` field)');
}
