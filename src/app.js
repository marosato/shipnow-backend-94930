import express from 'express';
import products from './routes/products.router.js';
import users from './routes/users.router.js';
import { Conflict, InvalidInput, NotFound } from './services/validation.js';
import mocks from './routes/mocks.router.js';

export function createApp(nodeEnv) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));
  app.use('/api/products', products);
  app.use('/api/users', users);
  if (['development', 'test'].includes(nodeEnv)) app.use('/api/mocks', mocks);
  app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

  // Express 5 propaga automáticamente los rechazos de los controladores async.
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error instanceof InvalidInput) return res.status(400).json({ error: error.message });
    if (error instanceof NotFound) return res.status(404).json({ error: error.message });
    if (error instanceof Conflict) return res.status(409).json({ error: error.message });
    if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido.' });
    if (error.type === 'entity.too.large') return res.status(413).json({ error: 'Cuerpo demasiado grande.' });
    res.status(500).json({ error: 'Error interno.' });
  });
  return app;
}
