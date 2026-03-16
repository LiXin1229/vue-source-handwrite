export const EMPTY_OBJ: { readonly [key: string]: any } = {}
export const NOOP = () => {}

export const isObject = (val: unknown): val is object => val !== null && typeof val === 'object'
export const isArray = Array.isArray
export const isSymbol = (val: unknown): val is symbol => typeof val === 'symbol'
export const isFunction = (val: unknown): val is Function => typeof val === 'function'
export const isString = (val: unknown): val is string => typeof val === 'string'
export const isPlainObject = (val: unknown): val is Record<string, unknown> =>
  Object.prototype.toString.call(val) === '[object Object]'

export const hasOwn = (val: object, key: string | symbol): key is keyof typeof val =>
  Object.prototype.hasOwnProperty.call(val, key)

export const toRawType = (value: unknown): string => {
  // extract "RawType" from strings like "[object RawType]"
  return Object.prototype.toString.call(value).slice(8, -1)
}

export const isOn = (key: string) =>
  key.charCodeAt(0) === 111 /* o */ &&
  key.charCodeAt(1) === 110 /* n */ &&
  // uppercase letter
  (key.charCodeAt(2) > 122 || key.charCodeAt(2) < 97)

export const invokeArrayFns = (fns: Function[]) => {
  for (let i = 0; i < fns.length; i++) {
    fns[i]() // 调用钩子方法
  }
}
