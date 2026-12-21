import { randomBytes, randomInt } from 'node:crypto';
import { USER_ROLES, ORDER_STATUS, ORDER_PRIORITY, DELIVERY_STATUS } from '../constants/index.js';
import { saveBatch } from '../repositories/mock.repository.js';
import { InvalidInput } from './validation.js';

const names = ['Ana', 'Luis', 'Lucía', 'Martín', 'Abril', 'Nicolás', 'Sofía', 'Pablo'];
const surnames = ['Pérez', 'Gómez', 'Arias', 'Vega', 'Ortega', 'Paz', 'Martínez'];
const pick = values => values[randomInt(values.length)];
const newId = () => randomBytes(12).toString('hex');

function quantity(query, body) {
  if (body !== undefined || Object.keys(query).length !== 1 ||
      typeof query.qty !== 'string' || !/^(?:[1-9]\d?|100)$/.test(query.qty)) {
    throw new InvalidInput('Enviá solo qty en la URL, como entero entre 1 y 100, sin cuerpo.');
  }
  return Number(query.qty);
}

function person(role) {
  const _id = newId();
  return { _id, name: pick(names) + ' ' + pick(surnames), email: _id + '@example.test', role };
}

export function users(query, body) {
  return Array.from({ length: quantity(query, body) }, (_, i) =>
    person(i % 2 === 0 ? USER_ROLES.USER : USER_ROLES.DRIVER));
}

// Cada caso vincula los dos estados para evitar entregas en curso sin conductor.
const scenarios = [
  [ORDER_STATUS.IN_TRANSIT, DELIVERY_STATUS.IN_TRANSIT],
  [ORDER_STATUS.PENDING, DELIVERY_STATUS.UNASSIGNED],
  [ORDER_STATUS.DELIVERED, DELIVERY_STATUS.DELIVERED]
];

export function dataset(query, body) {
  const qty = quantity(query, body);
  const batch = { users: [], orders: [], deliveries: [] };
  for (let i = 0; i < qty; i++) {
    const customer = person(USER_ROLES.USER);
    const driver = person(USER_ROLES.DRIVER);
    const [status, deliveryStatus] = scenarios[i % scenarios.length];
    const order = {
      _id: newId(), userId: customer._id, address: 'Calle de Prueba ' + randomInt(1, 5000),
      status, priority: pick(Object.values(ORDER_PRIORITY))
    };
    batch.users.push(customer, driver);
    batch.orders.push(order);
    batch.deliveries.push({
      _id: newId(), orderId: order._id, status: deliveryStatus,
      driverId: deliveryStatus === DELIVERY_STATUS.UNASSIGNED ? null : driver._id
    });
  }
  return batch;
}

export async function seedUsers(query, body) {
  const saved = await saveBatch({ users: users(query, body) });
  return saved.users;
}

export async function seedDataset(query, body) {
  return saveBatch(dataset(query, body));
}
