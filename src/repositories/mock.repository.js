import { randomUUID } from 'node:crypto';
import { User } from '../models/user.model.js';
import { Order } from '../models/order.model.js';
import { Delivery } from '../models/delivery.model.js';

// Un MongoDB local puede no admitir transacciones. Limitamos la compensación
// a los documentos de esta solicitud, incluso si insertMany falló a mitad.
export async function saveBatch({ users, orders = [], deliveries = [] }) {
  const mockBatch = randomUUID();
  const pending = [];
  const counts = {};
  try {
    for (const [Model, documents] of [[User, users], [Order, orders], [Delivery, deliveries]]) {
      if (!documents.length) continue;
      pending.push(Model);
      const saved = await Model.insertMany(documents.map(doc => ({ ...doc, mockBatch })), { ordered: true });
      counts[Model.collection.name] = saved.length;
    }
    return counts;
  } catch (error) {
    for (const Model of pending.reverse()) {
      await Model.deleteMany({ mockBatch });
    }
    throw error;
  }
}
