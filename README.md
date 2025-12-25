# Vue 3 源码学习与简易实现



### 本仓库主要包含两部分内容

1. **vue@3.4.23 部分源码（packages），并添加中文注释**
2. **vue3 核心原理的简易实现**



### 目录

```
study-vue/
├── packages/                 # 包管理目录（monorepo 结构）
│   ├── myvue/                # Vue 简易实现
│   │   ├── debug/            # 可以通过 vscode 调试 dist 下的构建产物
│   │   └── dist/             # myvue 的构建产物 (包含 myvue.js.map)
│   └── vue3/                 # Vue3 部分源码
│       ├── core-3.4.23/packages/vue/dist  # Vue3 打包结果
│       └── debug/            # 可调试 Vue3 源码
├── .gitignore
├── .prettierignore
├── .prettierrc.json
├── LICENSE
├── README.md                 # 项目说明文档
├── creat-monorepo.md         # monorepo 创建说明文档
├── package.json
├── pnpm-lock.yaml
├── pnpm-workspace.yaml
└── tsconfig.json
```



## 调试 Vue3 源码

### **/vue3/debug/reactive.html**

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Document</title>
    <!-- 已经打包好 vue，直接引入，通过 source map 可定位到 ts 源码 -->
    <script src="../core-3.4.23/packages/vue/dist/vue.global.js"></script>
  </head>
  <body>
    <div id="app"></div>
    <script>
      const { createApp, reactive } = Vue

      // debugger 添加断点
      const data = reactive({})

      createApp().mount('#app')
    </script>
  </body>
</html>

```

### **终端**

```
npx serve -l 5173
```

### **launch.json**

```
{
  "version": "0.2.0",
  "configurations": [
    {
      "name": "debug vue3",
      "request": "launch",
      "type": "msedge",
      "url": "http://localhost:5173/packages/vue3/debug/reactive.html",
      "webRoot": "${workspaceFolder}"
    },
    {
      "name": "debug myvue",
      "request": "launch",
      "type": "msedge",
      "url": "http://localhost:5173/packages/myvue/debug/reactive.html",
      "webRoot": "${workspaceFolder}"
    }
  ]
}

```

### **开始调试**

![](./resource/img01.png)



## 构建 myvue

### 安装依赖

```
pnpm install typescript minimist esbuild -Dw
```

### package.json

```
{
    // ...
    "type": "module",
    "scripts": {
      "dev": "node scripts/dev.js myvue -f esm"
    },
    // ...
}
```

### scripts/dev.js

```js
// 打包 packages 下的模块
import esbuild from 'esbuild'
import minimist from "minimist"
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { createRequire } from 'module'
const require = createRequire(import.meta.url)

const args = minimist(process.argv.slice(2))

const target = args._[0] ?? ''
const format = args.f ?? 'esm'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

const entry = resolve(__dirname, `../packages/${target}/index.ts`)
const pkg = require(`../packages/${target}/package.json`)

esbuild
	.context({
		entryPoints: [entry],
		outfile: resolve(
			// 输出的文件
			__dirname,
			`../packages/${target}/dist/${target}.js`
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
```

### 运行

```
pnpm run dev
```







