import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { config } from '../src/config/index.js';
import { connect, disconnect } from '../src/repositories/database.js';
import { USER_ROLES, PRODUCT_STATUS } from '../src/constants/index.js';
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
});
