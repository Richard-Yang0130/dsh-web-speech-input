import { defineConfig } from 'tsdown'

export default defineConfig([
  {
    clean: true,
    dts: false,
    entry: { index: 'src/index.ts' },
    format: 'esm',
    outDir: 'lib',
    platform: 'node',
  },
  {
    clean: false,
    dts: false,
    entry: { client: 'src/client.tsx' },
    outDir: 'lib',
  deps: {
    neverBundle: [
      '@deepseek-ai/cordis',
      '@deepseek-ai/dsh-client-ui-conversation/client',
      '@deepseek-ai/dsh-client-ui-slots',
      'react',
      'react/jsx-runtime',
    ],
  },
    format: 'cjs',
    outputOptions: {
    banner: 'window.__ModuleLoader__.load({ id: "@local/dsh-web-speech-input", factory: (require) => {',
    entryFileNames: '[name].js',
    footer: 'return module.exports; } });',
    intro: 'var module = { exports: {} }; var exports = module.exports;',
  },
    platform: 'browser',
    sourcemap: true,
  },
])
