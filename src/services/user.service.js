import * as repository from '../repositories/user.repository.js';
import { USER_ROLES } from '../constants/index.js';
import { InvalidInput, NotFound, Conflict, validateBody, normalizeName, validateId, pagination } from './validation.js';

export function getAll(query) {
  return repository.getAll(pagination(query));
}

export async function getById(id) {
  validateId(id);
  const user = await repository.getById(id);
  if (!user) throw new NotFound('Usuario no encontrado.');
  return user;
}

export async function create(body) {
  validateBody(body, ['name', 'email']);
  const name = normalizeName(body.name);
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new InvalidInput('Email inválido.');
  }
  const user = await repository.create({ name, email, role: USER_ROLES.USER });
  if (!user) throw new Conflict('El email ya está registrado.');
  return user;
}
