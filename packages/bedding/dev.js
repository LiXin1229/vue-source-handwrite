// 打包 packages 下的模块
import esbuild from 'esbuild'
import minimist from 'minimist'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)

const args = minimist(process.argv.slice(2))

const target = args._[0] ?? ''
const format = args.f ?? 'esm'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const entry = resolve(__dirname, `./src/${target}/index.ts`)
const pkg = require(`./package.json`)

esbuild
  .context({
    entryPoints: [entry],
    outfile: resolve(
      // 输出的文件
      __dirname,
      `./src/${target}/dist/${target}.js`
    ),
    bundle: true, // 全部打包
    sourcemap: true, // sourcemap源码映射
    format, // 打包格式 esm , cjs, iife
    globalName: pkg.buildOptions?.name, // 全局名配置
    platform: 'browser' // 平台
  })
  .then((ctx) => {
    console.log('watching~~~');
    return ctx.watch(); // 监控文件变化
  })
