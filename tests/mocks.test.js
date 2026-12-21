import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startApi } from './http.js';
import { USER_ROLES, MOCK_ROLES, ORDER_PRIORITY, ORDER_STATUS, DELIVERY_STATUS } from '../src/constants/index.js';
import { User } from '../src/models/user.model.js';
import { Order } from '../src/models/order.model.js';
import { Delivery } from '../src/models/delivery.model.js';

test('La vista de usuarios respeta la forma y los roles del ejemplo sin MongoDB', async t => {
  const request = await startApi(t, 'development');
  const users = await request('mocks/users?qty=2', 200);
  assert.deepEqual(users.map(u => u.rol), ['cliente', 'repartidor']);
  for (const user of users) {
    assert.deepEqual(Object.keys(user).sort(), ['email', 'nombre', 'rol']);
    assert.match(user.email, /@example\.test$/);
    assert.ok(user.nombre.trim());
  }
});

test('El lote máximo es válido y mantiene relaciones y estados coherentes', async t => {
  const request = await startApi(t);
  const { users, orders, deliveries } = await request('mocks/dataset?qty=100', 200);
  for (const dict of [MOCK_ROLES, ORDER_PRIORITY, ORDER_STATUS, DELIVERY_STATUS]) {
    assert.ok(Object.isFrozen(dict));
  }
  assert.deepEqual([users.length, orders.length, deliveries.length], [200, 100, 100]);
  assert.equal(new Set(users.map(u => u.email)).size, 200);
  for (const [Model, rows] of [[User, users], [Order, orders], [Delivery, deliveries]]) {
    for (const row of rows) await new Model(row).validate();
  }
  const roles = new Map(users.map(u => [u._id, u.role]));
  const states = new Map([
    [ORDER_STATUS.PENDING, DELIVERY_STATUS.UNASSIGNED],
    [ORDER_STATUS.IN_TRANSIT, DELIVERY_STATUS.IN_TRANSIT],
    [ORDER_STATUS.DELIVERED, DELIVERY_STATUS.DELIVERED]
  ]);
  for (const order of orders) {
    assert.equal(roles.get(order.userId), USER_ROLES.USER);
    const delivery = deliveries.find(d => d.orderId === order._id);
    assert.equal(delivery.status, states.get(order.status));
    if (order.status === ORDER_STATUS.PENDING) assert.equal(delivery.driverId, null);
    else assert.equal(roles.get(delivery.driverId), USER_ROLES.DRIVER);
  }
});

test('Rechaza cantidades inválidas o ambiguas antes de escribir', async t => {
  const request = await startApi(t);
  for (const query of ['', '?qty=0', '?qty=-1', '?qty=101', '?qty=1.5', '?qty=2&qty=3', '?qty=abc', '?qty=1&extra=1']) {
    await request('mocks/users' + query, 400);
    await request('mocks/seed' + query, 400, undefined, 'POST');
  }
  await request('mocks/seed/dataset?qty=1', 400, { qty: 2 });
});

test('Producción oculta las vistas previas y ambas escrituras', async t => {
  const request = await startApi(t, 'production');
  for (const path of ['users', 'dataset']) await request('mocks/' + path + '?qty=1', 404);
  for (const path of ['seed', 'seed/dataset']) await request('mocks/' + path + '?qty=1', 404, undefined, 'POST');
});
