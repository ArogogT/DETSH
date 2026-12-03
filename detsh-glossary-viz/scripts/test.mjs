import { build } from 'esbuild';
import { mkdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

await mkdir('.tmp', { recursive: true });
await build({
  entryPoints: ['test/parser.test.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'cjs',
  outfile: '.tmp/parser.test.cjs',
  sourcemap: 'inline',
  logLevel: 'warning',
});

const result = spawnSync(process.execPath, ['--test', '.tmp/parser.test.cjs'], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);
