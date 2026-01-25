function foo(x: string): number
function foo(x: number): string // 具体签名在前
function foo<T>(x: Ref<T>): T
function foo(x: any): any
function foo(x: any) {
  if (isString(x)) return Number(x)
  if (isNumer(x)) return x.toString()
  if (isRef(x)) {
    return x.value
  }
}

class Ref<T = any> {
  readonly __isRef = true
  constructor(private _value: T) {}
  get value() {
    return this._value
  }
}

// export function isRef<T>(r: Ref<T> | unknown): r is Ref<T> // 类型谓词：自动将 x 的类型收窄为 Ref<T>
// export function isRef(r: any): r is Ref {
//   return !!(r && r.__isRef === true)
// }
function isRef<T>(r: Ref<T>): r is Ref<T> {
  return r && r.__isRef
}

const isString = (value: unknown) => {
  return typeof value === 'string'
}

const isNumer = (value: unknown) => {
  return typeof value === 'number'
}

const xNum = foo('123')
const xStr = foo(10)
console.log(xNum)
console.log(xStr)

const xBool = foo(true)
console.log(xBool)

const xRef = foo(new Ref(1))

export {}
