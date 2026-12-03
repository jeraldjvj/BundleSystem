import { z } from 'zod';
import { HttpError } from '../utils/HttpError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    // Formatear issues con su ubicación: para lotes, la posición del array indica la fila del Excel
    const issues = result.error.issues.slice(0, 15).map(i => {
      const path = i.path.map(p => (typeof p === 'number' ? `fila ${p + 1}` : p)).join('.');
      return `${path || 'body'}: ${i.message}`;
    });
    const extra = result.error.issues.length > 15 ? ` (+${result.error.issues.length - 15} errores más)` : '';
    return next(new HttpError(400, `Error de validación — ${issues.join(' | ')}${extra}`, z.flattenError(result.error)));
  }
  req[source] = result.data;
  next();
};
