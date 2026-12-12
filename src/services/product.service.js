import * as repository from '../repositories/product.repository.js';
import { PRODUCT_STATUS } from '../constants/index.js';
import { InvalidInput, NotFound, validateBody, normalizeName, validateId, pagination } from './validation.js';

export function getAll(query) {
  return repository.getAll(pagination(query));
}

export async function getById(id) {
  validateId(id);
  const product = await repository.getById(id);
  if (!product) throw new NotFound('Producto no encontrado.');
  return product;
}

export async function create(body) {
  validateBody(body, ['name', 'price', 'stock']);
  const name = normalizeName(body.name);
  const { price, stock } = body;
  if (!Number.isFinite(price) || price < 0) {
    throw new InvalidInput('price debe ser un número no negativo.');
  }
  if (!Number.isSafeInteger(stock) || stock < 0) {
    throw new InvalidInput('stock debe ser un entero no negativo.');
  }
  const status = stock > 0 ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK;
  return repository.create({ name, price, stock, status });
}
