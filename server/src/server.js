import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { ensureDepartments } from './services/department.service.js';

async function start() {
  await connectDatabase(env.mongoUri);
  await ensureDepartments();
  const app = createApp();
  app.listen(env.port, () => {
    const ai = env.gemini.apiKey ? `Gemini (${env.gemini.model}) with local fallback` : 'local keyword engine (no GEMINI_API_KEY)';
    console.log(`CivicSense API listening on http://localhost:${env.port}`);
    console.log(`AI engine: ${ai}`);
  });
}

start().catch((error) => {
  console.error('Failed to start server:', error.message);
  process.exit(1);
});
