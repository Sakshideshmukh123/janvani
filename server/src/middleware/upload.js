import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export const UPLOAD_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../uploads');

const ALLOWED = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${ALLOWED[file.mimetype]}`),
});

const multerUpload = multer({
  storage,
  limits: { fileSize: env.maxUploadBytes, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED[file.mimetype]) {
      cb(ApiError.badRequest('Only JPEG, PNG or WebP photos are allowed'));
      return;
    }
    cb(null, true);
  },
});

/** Checks the file's magic bytes so a renamed non-image cannot be stored. */
async function hasImageSignature(filePath) {
  const handle = await fs.open(filePath, 'r');
  try {
    const { buffer } = await handle.read(Buffer.alloc(12), 0, 12, 0);
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng = buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    const isWebp = buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
    return isJpeg || isPng || isWebp;
  } finally {
    await handle.close();
  }
}

export function uploadPhoto(fieldName) {
  const single = multerUpload.single(fieldName);
  return (req, res, next) => {
    single(req, res, async (err) => {
      if (err) return next(err);
      if (!req.file) return next();
      try {
        if (!(await hasImageSignature(req.file.path))) {
          await fs.unlink(req.file.path).catch(() => {});
          return next(ApiError.badRequest('The uploaded file is not a valid image'));
        }
        return next();
      } catch (checkError) {
        return next(checkError);
      }
    });
  };
}

export async function removeUploadedFile(file) {
  if (file?.path) await fs.unlink(file.path).catch(() => {});
}
