import { serve } from '@hono/node-server';
import { createServer } from 'vite';
import { createApp } from '../server/app';
import { currentEnv } from './env';

const env = currentEnv();
const api = createApp(env);
const apiPort = 8787;

serve({ fetch: api.fetch, port: apiPort, hostname: '127.0.0.1' }, (info) => {
  console.log(`API listening on http://127.0.0.1:${info.port}`);
});

const vite = await createServer();
await vite.listen();
vite.printUrls();
