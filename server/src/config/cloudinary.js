import { v2 as cloudinary } from 'cloudinary';
import { isPlaceholderEnv } from './constants.js';

/**
 * Check whether all required Cloudinary credentials are configured (non-placeholder).
 */
export const isCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return (
    !isPlaceholderEnv(CLOUDINARY_CLOUD_NAME) &&
    !isPlaceholderEnv(CLOUDINARY_API_KEY) &&
    !isPlaceholderEnv(CLOUDINARY_API_SECRET)
  );
};

/**
 * Configure Cloudinary SDK from environment variables.
 */
export const configureCloudinary = () => {
  if (!isCloudinaryConfigured()) {
    console.warn(
      'Warning: Cloudinary credentials are missing or placeholders in server/.env. Image uploads will return 503 until configured.'
    );
    return false;
  }

  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME.trim(),
    api_key: process.env.CLOUDINARY_API_KEY.trim(),
    api_secret: process.env.CLOUDINARY_API_SECRET.trim(),
    secure: true,
  });

  return true;
};

/**
 * Upload an in-memory image buffer to Cloudinary under the matchmylook folder.
 * @param {Buffer} fileBuffer
 * @param {string} mimetype
 * @returns {Promise<{url: string, publicId: string}>}
 */
export const uploadBufferToCloudinary = (fileBuffer, mimetype) => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      const err = new Error('Image upload/AI service not configured');
      err.statusCode = 503;
      return reject(err);
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'matchmylook/dresses',
        resource_type: 'image',
        transformation: [
          { width: 1400, height: 1800, crop: 'limit' },
          { quality: 'auto:good', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format || mimetype,
        });
      }
    );

    uploadStream.end(fileBuffer);
  });
};

/**
 * Delete an image from Cloudinary by publicId (best-effort cleanup).
 * @param {string} publicId
 */
export const deleteFromCloudinary = async (publicId) => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
  } catch (err) {
    console.error(`Failed to delete Cloudinary asset ${publicId}:`, err.message);
  }
};

export default cloudinary;
