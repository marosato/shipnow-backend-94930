import { User } from '../src/models/user.model.js';
import { Order } from '../src/models/order.model.js';
import { Delivery } from '../src/models/delivery.model.js';
import { dataset } from '../src/services/mock.service.js';
import { saveBatch } from '../src/repositories/mock.repository.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { config } from '../src/config/index.js';
import { connect, disconnect } from '../src/repositories/database.js';
import { USER_ROLES, PRODUCT_STATUS, DELIVERY_STATUS } from '../src/constants/index.js';
import { startApi } from './http.js';

test('Integración HTTP contra una base de prueba vacía', async t => {
  const uri = new URL(config.mongoUri);
  if (config.nodeEnv !== 'test' || !uri.pathname.endsWith('_test')) {
    throw new Error('Usá NODE_ENV=test y una base con sufijo _test.');
  }
  await connect(config.mongoUri);
  t.after(disconnect);
  const request = await startApi(t);
  const unique = randomUUID();

  await t.test('Productos: guarda ambos estados, consulta y pagina', async () => {
    for (const stock of [3, 0]) {
      const product = await request('products', 201, { name: ' Caja ', price: 12.5, stock });
      assert.equal(product.status, stock ? PRODUCT_STATUS.AVAILABLE : PRODUCT_STATUS.OUT_OF_STOCK);
      assert.equal(product.name, 'Caja');
      assert.deepEqual(await request('products/' + product._id, 200), product);
    }
    const first = await request('products?limit=1', 200);
    const second = await request('products?page=2&limit=1', 200);
    assert.equal(first.length, 1);
    assert.equal(second.length, 1);
    assert.notEqual(first[0]._id, second[0]._id);
  });

  await t.test('Usuarios: normaliza el correo, asigna rol y rechaza duplicados', async () => {
    const email = unique + '@example.com';
    const user = await request('users', 201, { name: 'Ana', email: ' ' + email.toUpperCase() + ' ' });
    assert.equal(user.email, email);
    assert.equal(user.role, USER_ROLES.USER);
    assert.deepEqual(await request('users/' + user._id, 200), user);
    assert.equal((await request('users?limit=1', 200)).length, 1);
    await request('users', 409, { name: 'Otra', email });
  });

  await t.test('Un ID válido inexistente devuelve 404', async () => {
    for (const path of ['products', 'users']) await request(path + '/000000000000000000000000', 404);
  });

  const counts = () => Promise.all([User, Order, Delivery].map(Model => Model.countDocuments()));

  await t.test('Los GET de mocks no escriben y seed agrega exactamente diez usuarios', async () => {
    const before = await counts();
    await request('mocks/users?qty=2', 200);
    await request('mocks/dataset?qty=3', 200);
    assert.deepEqual(await counts(), before);
    const result = await request('mocks/seed?qty=10', 201, undefined, 'POST');
    assert.deepEqual(result, { insertados: 10, coleccion: 'usuarios' });
    assert.deepEqual(await counts(), [before[0] + 10, before[1], before[2]]);
  });

  await t.test('Dos lotes conservan pedidos, clientes y repartidores vinculados', async () => {
    const [users, orders, deliveries] = await counts();
    for (let i = 1; i <= 2; i++) {
      const result = await request('mocks/seed/dataset?qty=3', 201, undefined, 'POST');
      assert.deepEqual(result.insertados, { users: 6, orders: 3, deliveries: 3 });
      assert.deepEqual(await counts(), [users + 6 * i, orders + 3 * i, deliveries + 3 * i]);
    }
    const rows = await Delivery.find({ mockBatch: { $exists: true } })
      .populate({ path: 'orderId', populate: { path: 'userId' } }).populate('driverId');
    assert.ok(rows.length >= 6);
    for (const row of rows) {
      assert.equal(row.orderId.userId.role, USER_ROLES.USER);
      if (row.status === DELIVERY_STATUS.UNASSIGNED) assert.equal(row.driverId, null);
      else assert.equal(row.driverId.role, USER_ROLES.DRIVER);
    }
  });

  await t.test('Un duplicado en la última colección revierte solo el lote fallido', async () => {
    const before = await counts();
    const batch = dataset({ qty: '2' });
    batch.deliveries[1].orderId = batch.deliveries[0].orderId;
    await assert.rejects(saveBatch(batch), { code: 11000 });
    assert.deepEqual(await counts(), before);
    assert.equal(await User.findById(batch.users[0]._id), null);
  });
});
