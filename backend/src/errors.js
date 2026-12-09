/** Erreur métier renvoyée telle quelle au client, au format { error: { code, message, fields? } }. */
export class HttpError extends Error {
  constructor(status, code, message, fields) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

export const badRequest = (message, fields) => new HttpError(400, 'BAD_REQUEST', message, fields);
export const unauthorized = (message = 'Session expirée ou invalide, reconnectez-vous.') =>
  new HttpError(401, 'UNAUTHENTICATED', message);
export const forbidden = (message = "Vous n'avez pas les droits pour cette action.") =>
  new HttpError(403, 'FORBIDDEN', message);
export const notFound = (message = 'Ressource introuvable.') => new HttpError(404, 'NOT_FOUND', message);
export const conflict = (code, message) => new HttpError(409, code, message);
export const validationError = (fields, message = 'Certains champs sont invalides.') =>
  new HttpError(422, 'VALIDATION_ERROR', message, fields);

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    const body = { code: err.code, message: err.message };
    if (err.fields) body.fields = err.fields;
    return res.status(err.status).json({ error: body });
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_JSON', message: 'Le corps de la requête n’est pas un JSON valide.' } });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'La requête est trop volumineuse.' } });
  }
  console.error(err);
  return res.status(500).json({ error: { code: 'INTERNAL', message: 'Erreur interne du serveur.' } });
}
