import { FileValidator } from '@nestjs/common';
import { extname } from 'node:path';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
];

const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp', '.svg'];

export class IconFileValidator extends FileValidator {
  isValid(file?: Express.Multer.File) {
    if (!file) {
      return false;
    }

    const mime = file.mimetype?.toLowerCase() ?? '';
    const extension = extname(file.originalname).toLowerCase();

    return (
      ALLOWED_MIME_TYPES.includes(mime) || ALLOWED_EXTENSIONS.includes(extension)
    );
  }

  buildErrorMessage() {
    return 'Недопустимый тип изображения. Используйте JPEG, PNG, WebP или SVG';
  }
}
