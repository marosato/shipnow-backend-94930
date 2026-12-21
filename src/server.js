import { config } from './config/index.js';
import { createApp } from './app.js';
import { connect, disconnect } from './repositories/database.js';

try {
  await connect(config.mongoUri);
  const server = createApp(config.nodeEnv).listen(config.port, '127.0.0.1', async error => {
    if (error) {
      console.error('No se pudo abrir el puerto ' + config.port + '. Verificá si está ocupado.');
      await disconnect();
      process.exitCode = 1;
      return;
    }
    console.log('ShipNow: http://127.0.0.1:' + config.port);
  });

  function shutdown() {
    server.close(() => disconnect());
  }
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
} catch {
  console.error('No se pudo iniciar MongoDB. Revisá MONGODB_URI y la disponibilidad del servidor.');
  await disconnect();
  process.exitCode = 1;
}
