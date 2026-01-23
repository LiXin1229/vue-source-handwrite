export const isObject = (val: unknown): val is object => val !== null && typeof val === 'object'
export const isArray = Array.isArray
export const isSymbol = (val: unknown): val is symbol => typeof val === 'symbol'
export const isFunction = (val: unknown): val is Function => typeof val === 'function'
// export const isPlainObject = (val: unknown): val is object =>
//   Object.prototype.toString.call(val) === '[object Object]'
export const isPlainObject = (val: unknown): val is Record<string, unknown> =>
  Object.prototype.toString.call(val) === '[object Object]'

export const hasOwn = (val: object, key: string | symbol): key is keyof typeof val =>
  Object.prototype.hasOwnProperty.call(val, key)
