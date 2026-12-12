import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { USER_ROLES, PRODUCT_STATUS } from '../src/constants/index.js';
import { startApi } from './http.js';

const valid = { PORT: '8080', NODE_ENV: 'test', MONGODB_URI: 'mongodb://127.0.0.1:27017/test' };

for (const [key, value] of [
  ['PORT', ''], ['NODE_ENV', ''], ['MONGODB_URI', ''],
  ['PORT', '65536'], ['PORT', '1.5'], ['PORT', '0'],
  ['NODE_ENV', 'otro'], ['MONGODB_URI', 'https://example.com']
]) {
  test('El arranque rechaza ' + key + '=' + value, () => {
    const result = spawnSync(process.execPath, ['src/server.js'], {
      env: { ...valid, [key]: value }, encoding: 'utf8', timeout: 5000
    });
    assert.equal(result.status, 1);
    assert.match(result.stderr, new RegExp(key));
    assert.doesNotMatch(result.stdout, /ShipNow:/);
  });
}

test('Los roles y estados son inmutables', () => {
  assert.ok(Object.isFrozen(USER_ROLES) && Object.isFrozen(PRODUCT_STATUS));
  assert.throws(() => { USER_ROLES.USER = 'otro'; }, TypeError);
});

test('HTTP: los datos inválidos se rechazan antes de consultar MongoDB', async t => {
  const request = await startApi(t);
  await request('products/abc', 400);
  await request('users/abc', 400);
  await request('products?limit=101', 400);
  await request('users?page=1&page=2', 400);
  await request('users', 400, { name: 'Ana', email: 'ana@example.com', role: USER_ROLES.ADMIN });
  await request('users', 400, { name: 'Ana', email: 'aaa' });
  await request('products', 400, { name: 'Caja', price: 5, stock: -2 });
  await request('products', 400, { name: 'Caja', price: '5', stock: 1 });
  await request('products', 400, { name: 'Caja', price: 5, stock: 1, status: PRODUCT_STATUS.OUT_OF_STOCK });
  await request('inexistente', 404);
});
