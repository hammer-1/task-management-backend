// src/server.ts
// Process entrypoint: builds the app and binds the configured port.

import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();

app.listen(env.PORT, () => {
  // eslint-disable-next-line no-console
  console.log(
    `[backend] listening on http://localhost:${env.PORT} (env: ${env.NODE_ENV})`,
  );
  // eslint-disable-next-line no-console
  console.log(`[backend] CORS origin: ${env.CORS_ORIGIN}`);
});
