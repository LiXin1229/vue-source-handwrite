export const main = () => {
  const user = {
    name: 'isomer',
    get uppercaseName() {
      return this.name.toUpperCase()
    },
  }

  const proxy = new Proxy(user, {
    get(target, key, receiver) {
      console.log(`proxy 拦截 [${key.toString()}]`)

      // return target[key]  直接在 原始对象 user 上执行 getter, 不会触发 proxy 拦截 [name]

      return Reflect.get(target, key, receiver) // 以 receiver 作为 this 上下文，去读取 target[key]
    },
  })

  proxy.uppercaseName
}
