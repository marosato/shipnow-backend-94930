import { User } from '../models/user.model.js';

const fields = '_id name email role';

export function getAll({ page, limit }) {
  return User.find({}, fields).sort({ _id: 1 })
    .skip((page - 1) * limit).limit(limit).lean().exec();
}

export function getById(id) {
  return User.findById(id, fields).lean().exec();
}

export async function create(user) {
  try {
    const saved = await User.create(user);
    return saved.toObject();
  } catch (error) {
    // Traducimos la colisión del índice sin exponer detalles de MongoDB al servicio.
    if (error.code === 11000 && error.keyPattern?.email) return null;
    throw error;
  }
}
