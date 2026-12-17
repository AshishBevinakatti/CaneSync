const app = require('./app');
const env = require('./config/env');
const { testConnection, closePool } = require('./config/db');

let server;

async function startServer() {
  try {
    await testConnection();
    console.log('MySQL connection established.');
  } catch (error) {
    console.warn(
      'MySQL connection not available at startup. Server will start in degraded mode:',
      error.message
    );
  }

  server = app.listen(env.port, () => {
    console.log(`CaneSync server running on http://localhost:${env.port} (${env.nodeEnv})`);
  });
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  await closePool();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();