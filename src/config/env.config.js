import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

function required(key) {
  const value = process.env[key]?.trim();
  if (!value) throw new Error('Falta la variable obligatoria ' + key);
  return value;
}

const port = required('PORT');
const nodeEnv = required('NODE_ENV');
const mongoUri = required('MONGODB_URI');

if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  throw new Error('PORT debe ser un entero entre 1 y 65535.');
}
if (!['development', 'test', 'production'].includes(nodeEnv)) {
  throw new Error('NODE_ENV debe ser development, test o production.');
}
if (!/^mongodb(?:\+srv)?:\/\/[^/\s?#]+(?:[/?][^\s]*)?$/.test(mongoUri)) {
  throw new Error('MONGODB_URI debe indicar una dirección de MongoDB válida.');
}

export const config = Object.freeze({ port: Number(port), nodeEnv, mongoUri });
