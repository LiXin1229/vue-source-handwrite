## 搭建 monorepo 仓库

已有 pnpm



### 创建 .npmrc 文件

```
shamefully-hoist = true // 将依赖拍平
```



### 配置 workspace

将 packages 下所有的目录都作为包进行管理

```
packages:
  - "packages/*"
```



### 安装依赖

安装打包所需要的依赖

```
pnpm install typescript minimist esbuild -D -w
```



### typescript 配置

```
pnpm tsc --init
```

```
// tsconfig.json
{
	"compilerOptions": {
		"outDir": "dist", // 输出的目录
		"sourceMap": true, // 采用sourcemap
		"target": "es2016", // 目标语法
		"module": "esnext", // 模块格式
		"moduleResolution": "node", // 模块解析方式
		"strict": false, // 严格模式
		"resolveJsonModule": true, // 解析json模块
		"esModuleInterop": true, // 允许通过es6语法引入commonjs模块
		"jsx": "preserve", // jsx 不转义
		"lib": ["esnext", "dom"], // 支持的类库 esnext及dom
		"baseUrl": ".", // 路径解析
		"paths": {
				"@vue/*": ["packages/*/src"]
		}
	}
}
```



### 创建模块

在`packages`目录下新建两个 package

#### reactivity

```
reactivity/
├── dist/               # 构建输出目录
│   ├── reactivity.js
│   └── reactivity.js.map
├── src/                # 源码目录
│   └── index.ts        # 入口文件
└── package.json        # 包配置文件
```

**reactivity/package.json**

```
{
  "name": "@vue/reactivity",
  "version": "1.0.0",
  "module": "dist/reactivity.esm-bundler.js",
  "unpkg": "dist/reactivity.global.js",
  "buildOptions": {
    "name": "VueReactivity",
    "formats": [
      "esm-bundler",
      "esm-browser",
      "cjs",
      "global"
    ]
  },
  "dependencies": {
    "@vue/shared": "workspace:*"
  }
}
```

- `global` 立即执行函数的格式，会暴露全局对象
- `esm-browser` 在浏览器中使用的格式，内联所有的依赖项。
- `esm-bundler` 在构建工具中使用的格式，不提供 `.prod` 格式，在构建应用程序时会被构建工具一起进行打包压缩。
- `cjs` 在 `node` 中使用的格式，服务端渲染。

### 开发环境`esbuild`打包

```
"scripts": {
    "dev": "node scripts/dev.js reactivity -f esm"
}
```

#### scripts/dev.js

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
// console.log(__filename, __dirname)

const entry = resolve(__dirname, `../packages/${target}/src/index.ts`)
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

