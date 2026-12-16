import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { ensureSeedData } from './utils/seed.js';
import { createApp } from './app.js';

async function bootstrap() {
  try {
    const dbStatus = await connectDatabase();
    await ensureSeedData();
    const app = createApp();
    app.listen(env.port, '0.0.0.0', () => {
      console.log(`TalentTrail API running on http://127.0.0.1:${env.port} [DB: ${dbStatus.mode}]`);
    });
  } catch (err) {
    console.error('Failed to start TalentTrail server:', err);
    process.exit(1);
  }
}

bootstrap();

