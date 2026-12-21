import * as mocks from '../services/mock.service.js';
import { MOCK_ROLES } from '../constants/index.js';

export function previewUsers(req, res) {
  const users = mocks.users(req.query, req.body);
  res.json(users.map(({ name, email, role }) => ({ nombre: name, email, rol: MOCK_ROLES[role] })));
}

export function previewDataset(req, res) {
  res.json(mocks.dataset(req.query, req.body));
}

export async function seedUsers(req, res) {
  const insertados = await mocks.seedUsers(req.query, req.body);
  res.status(201).json({ insertados, coleccion: 'usuarios' });
}

export async function seedDataset(req, res) {
  const insertados = await mocks.seedDataset(req.query, req.body);
  res.status(201).json({ insertados });
}
