import { Product } from '../models/product.model.js';

const fields = '_id name price stock status';

export function getAll({ page, limit }) {
  return Product.find({}, fields).sort({ _id: 1 })
    .skip((page - 1) * limit).limit(limit).lean().exec();
}

export function getById(id) {
  return Product.findById(id, fields).lean().exec();
}

export async function create(product) {
  const saved = await Product.create(product);
  return saved.toObject();
}
