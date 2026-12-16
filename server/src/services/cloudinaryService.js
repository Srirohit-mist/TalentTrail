import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';

const hasCloudinary =
  Boolean(env.cloudinary.cloudName) &&
  Boolean(env.cloudinary.apiKey) &&
  Boolean(env.cloudinary.apiSecret);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

export async function uploadBufferAsset(
  buffer,
  { folder = 'talenttrail', filename = 'asset', mimetype = 'application/octet-stream' } = {}
) {
  if (hasCloudinary) {
    try {
      return await Promise.race([
        new Promise((resolve, reject) => {
          const stream = cloudinary.uploader.upload_stream(
            {
              folder,
              resource_type: 'auto',
              public_id: `${filename.replace(/\.[^/.]+$/, '')}-${Date.now()}`,
            },
            (error, result) => {
              if (error) return reject(error);
              resolve({ url: result.secure_url, provider: 'cloudinary', publicId: result.public_id });
            }
          );
          stream.end(buffer);
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Cloudinary upload timeout')), 8000)),
      ]);
    } catch (error) {
      console.error('Cloudinary upload fallback:', error.message);
    }
  }

  // Render has an ephemeral disk and MongoDB documents have a 16 MB limit.
  // Keep resume analysis working without Cloudinary, but never persist a whole
  // uploaded file as an oversized data URL in the database.
  return {
    url: '',
    provider: 'not-configured',
    publicId: `local-${Date.now()}`,
  };
}
