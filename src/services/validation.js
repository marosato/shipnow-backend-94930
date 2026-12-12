export class InvalidInput extends Error {}
export class NotFound extends Error {}
export class Conflict extends Error {}

export function validateBody(body, fields) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(key => !fields.includes(key))) {
    throw new InvalidInput('Se esperan únicamente estos campos: ' + fields.join(', '));
  }
}

export function normalizeName(name) {
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
    throw new InvalidInput('name debe tener entre 1 y 100 caracteres.');
  }
  return name.trim();
}

export function validateId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) throw new InvalidInput('ID inválido.');
}

function positiveInteger(value, max) {
  return typeof value === 'string' && /^[1-9]\d*$/.test(value) && Number(value) <= max;
}

export function pagination(query) {
  const { page = '1', limit = '20' } = query;
  if (Object.keys(query).some(key => !['page', 'limit'].includes(key)) ||
      !positiveInteger(page, 1000000) || !positiveInteger(limit, 100)) {
    throw new InvalidInput('Usá page entre 1 y 1000000 y limit entre 1 y 100.');
  }
  return { page: Number(page), limit: Number(limit) };
}
