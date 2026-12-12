import assert from 'node:assert/strict';
import { once } from 'node:events';
import { app } from '../src/app.js';

export async function startApi(t) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  return async function request(path, expected, body) {
    const options = body === undefined ? {} : {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
    };
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/' + path, options);
    const json = await response.json();
    assert.equal(response.status, expected, path + ': ' + JSON.stringify(json));
    if (expected >= 400) assert.ok(json.error);
    return json.data;
  };
}
