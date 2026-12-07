import app from './app.js';
import env from './config/env.js';
import { testDatabaseConnection } from './config/db.js';

async function startServer() {
  try {
    await testDatabaseConnection();
    console.log('MySQL database connection verified.');
  } catch (error) {
    console.warn(
      `MySQL connection not established (${error.code || error.message}). ` +
        'Configure backend/.env with valid database credentials before running database queries.'
    );
  }

  const server = app.listen(env.port, () => {
    console.log(`Backend server listening on http://localhost:${env.port} (${env.nodeEnv})`);
  });

  return server;
}

startServer();
