import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// 获取模块标识（支持简写：'dev-sub' → './src/dev-sub/index.ts'）
const input = process.argv[2]
// console.log('argv:', process.argv)

if (!input) {
  console.error('❌ 请指定模块名，例如：pnpm run dev <模块名>')
  console.error('   或完整路径：pnpm run dev ./src/my-module.ts')
  process.exit(1)
}

// 自动解析为标准路径
let modulePath: string

if (input.startsWith('.') || input.startsWith('/')) {
  // 用户传了完整路径（如 ./src/xxx.ts）
  modulePath = input
} else {
  // 用户传了简写名（如 'dev-sub'）
  modulePath = `./src/${input}/index.ts`
}

// 解析为绝对路径并检查存在性
const absPath = resolve(modulePath)
if (!existsSync(absPath)) {
  console.error(`❌ 模块文件不存在: ${absPath}`)
  console.error(`💡 请确保文件存在，或使用完整路径（如 ./src/my-module.ts）`)
  process.exit(1)
}

// 动态导入
;(async () => {
  try {
    const url = pathToFileURL(absPath).href
    const mod = await import(url)

    if (typeof mod.main !== 'function') {
      console.error(`❌ 模块未导出 main 函数: ${absPath}`)
      process.exit(1)
    }

    await mod.main()
  } catch (err) {
    console.error(`💥 运行模块时出错 (${absPath}):`, err)
    process.exit(1)
  }
})()
