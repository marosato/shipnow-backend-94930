import * as service from '../services/product.service.js';

export async function list(req, res) {
  const data = await service.getAll(req.query);
  res.status(200).json({ data });
}

export async function get(req, res) {
  const data = await service.getById(req.params.id);
  res.status(200).json({ data });
}

export async function create(req, res) {
  const data = await service.create(req.body);
  res.status(201).json({ data });
}
