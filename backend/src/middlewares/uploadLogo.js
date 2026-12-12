import multer from 'multer';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { HttpError } from '../utils/HttpError.js';

// Ruta absoluta fija para uploads (coincide con el volumen montado en Docker)
const uploadsDir = '/app/backend/uploads';
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME = new Set(['image/png', 'image/svg+xml']);
const EXT_BY_MIME = { 'image/png': '.png', 'image/svg+xml': '.svg' };

const storage = multer.diskStorage({
  destination: uploadsDir,
  filename: (_req, file, cb) => {
    const ext = EXT_BY_MIME[file.mimetype] || '.png';
    cb(null, `logo_${Date.now()}_${crypto.randomBytes(8).toString('hex')}${ext}`);
  },
});

export const uploadLogo = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME.has(file.mimetype)) {
      return cb(new HttpError(422, 'Solo se permiten logos en formato PNG o SVG'));
    }
    cb(null, true);
  },
});
