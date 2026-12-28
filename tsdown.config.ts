import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: { index: './src/index.ts' },
  outExtensions: () => ({ dts: '.d.ts' }),
  deps: {
    neverBundle: ['vue'],
  },
  dts: {
    dtsOnly: true,
    generator: 'tsgo',
    tsgo: {
      moduleUrl: import.meta.resolve('typescript'),
      runExternalCode: true,
    },
  },
})
