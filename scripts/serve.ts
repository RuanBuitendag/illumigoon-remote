/*
 * The API server of the laptop, alone, for work on the app in a browser.
 *   tsx scripts/serve.ts          the real lights of the house
 *   tsx scripts/serve.ts --fake   lights that exist only in memory
 *   tsx scripts/serve.ts --page   also serves the built page from dist
 */
import { join } from 'node:path';
import { startLaptop } from '@illumigoon/api/node';

const has = (flag: string) => process.argv.includes(flag);

const server = await startLaptop({
  port: Number(process.env['ILLUMIGOON_PORT'] ?? 4310),
  isFake: has('--fake'),
  ...(has('--page') ? { staticRoot: join(process.cwd(), 'dist') } : {}),
});
console.log(`Illumigoon API on http://127.0.0.1:${server.port} (${has('--fake') ? 'fake lights' : 'the lights of the house'})`);
