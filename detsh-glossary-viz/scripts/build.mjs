import { build, context } from 'esbuild';
import { mkdir } from 'node:fs/promises';

const watch = process.argv.includes('--watch');
await mkdir('dist', { recursive: true });

/** @type {import('esbuild').BuildOptions} */
const extensionOptions = {
  entryPoints: ['src/extension.ts'],
  bundle: true,
  platform: 'node',
  target: 'node18',
  format: 'cjs',
  outfile: 'dist/extension.js',
  external: ['vscode'],
  sourcemap: watch ? 'inline' : false,
  logLevel: 'warning',
};

/** @type {import('esbuild').BuildOptions} */
const webviewOptions = {
  entryPoints: ['src/webview/main.ts'],
  bundle: true,
  platform: 'browser',
  target: 'chrome110',
  format: 'iife',
  outfile: 'media/main.js',
  sourcemap: watch ? 'inline' : false,
  logLevel: 'warning',
};

if (watch) {
  const extensionContext = await context(extensionOptions);
  const webviewContext = await context(webviewOptions);
  await Promise.all([extensionContext.watch(), webviewContext.watch()]);
  console.log('Watching extension and webview sources…');
} else {
  await Promise.all([build(extensionOptions), build(webviewOptions)]);
}
