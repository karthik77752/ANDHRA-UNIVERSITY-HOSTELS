import { env } from './config/env.js';
import { createApp } from './app.js';

const app = createApp();

app.listen(env.port, '0.0.0.0', () => {
  console.log(`Andhra University Hostels API running on port ${env.port}`);
});
