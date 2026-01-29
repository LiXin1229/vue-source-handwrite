import { reactive, effect, targetMap, isReactive } from '../src'
import { test, expect, describe, vi } from 'vitest'

describe('reactivity/effect', () => {
  // effect 创建时应该被调用一次
  test('should run the passed function once (wrapped by a effect)', () => {
    const fnSpy = vi.fn(() => {}) // 创建一个 spy 函数（间谍函数）
    effect(fnSpy)
    expect(fnSpy).toHaveBeenCalledTimes(1) // 断言：fnSpy 被调用了 恰好 1 次
  })

  // effect 可以监视并响应基本属性
  test('should observe basic properties', () => {
    let dummy
    const counter = reactive({ num: 0 })
    effect(() => (dummy = counter.num))

    expect(dummy).toBe(0)
    counter.num = 7
    expect(dummy).toBe(7)
  })

  // effect 可以监视并响应多个基本属性
  test('should observe multiple properties', () => {
    let dummy
    const counter = reactive({ num1: 0, num2: 0 })
    effect(() => (dummy = counter.num1 + counter.num1 + counter.num2))

    expect(dummy).toBe(0)
    counter.num1 = counter.num2 = 7
    expect(dummy).toBe(21)
  })

  test('should observe multiple properties-2', () => {
    let dummy
    const counter = reactive({ num1: 0, num2: 0 })
    effect(() => (dummy = counter.num1 + counter.num1 + counter.num2))

    expect(dummy).toBe(0)
    counter.num1 = 7
    expect(dummy).toBe(14)
    counter.num2 = 7
    expect(dummy).toBe(21)
  })

  // 多个 effect 可以同时监测同一个响应源
  test('should handle multiple effects', () => {
    let dummy1, dummy2
    const counter = reactive({ num: 0 })
    effect(() => (dummy1 = counter.num))
    effect(() => (dummy2 = counter.num))

    expect(dummy1).toBe(0)
    expect(dummy2).toBe(0)
    counter.num++
    expect(dummy1).toBe(1)
    expect(dummy2).toBe(1)
  })

  // effect 可以监视嵌套的响应式对象
  test('should observe nested properties', () => {
    let dummy
    const counter = reactive({ nested: { num: 0 } })
    effect(() => (dummy = counter.nested.num))

    expect(dummy).toBe(0)
    counter.nested.num = 8
    expect(dummy).toBe(8)
  })

  // effect 依赖收集仅发生在实际访问的属性路径上
  test('lazy dependency collection-1', () => {
    let dummy
    const counter = reactive({ nested: { num: 0 } }) // counter 已经被包裹为 reactive, nested 是普通对象
    const spy = vi.fn(() => {
      dummy = counter.nested // nested 通过惰性递归被包裹为 reactive, 并且 counter.nested 被收集为依赖
    })
    effect(spy)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(dummy).toEqual(counter.nested)

    counter.nested.num = 8 // effect 不会再触发，因为 nested.num 没有被收集为依赖，只有 effect(() => counter.nested.num) 才会收集 nested.num
    expect(spy).toHaveBeenCalledTimes(1)
    expect(dummy).toEqual(counter.nested)
  })

  // effect 依赖收集仅发生在实际访问的属性路径上
  test('lazy dependency collection-2', () => {
    const obj = reactive({ a: { b: { c: 1 } } })
    const spy1 = vi.fn(() => obj.a)
    const spy2 = vi.fn(() => obj.a.b)
    const spy3 = vi.fn(() => obj.a.b.c)

    effect(spy1)
    effect(spy2)
    effect(spy3)

    obj.a.b.c = 2
    expect(spy1).toBeCalledTimes(1)
    expect(spy2).toBeCalledTimes(1)
    expect(spy3).toBeCalledTimes(2)

    obj.a.b = { c: 3 }
    expect(spy1).toBeCalledTimes(1)
    expect(spy2).toBeCalledTimes(2)
    expect(spy3).toBeCalledTimes(3)

    obj.a = { b: { c: 4 } }
    expect(spy1).toBeCalledTimes(2)
    expect(spy2).toBeCalledTimes(3)
    expect(spy3).toBeCalledTimes(4)
  })

  // effect 可以监视响应式对象属性的删除操作
  test('should observe delete operations', () => {
    let dummy
    const obj = reactive<{
      prop?: string
    }>({ prop: 'value' })
    effect(() => (dummy = obj.prop))

    expect(dummy).toBe('value')
    delete obj.prop
    expect(dummy).toBe(undefined)
  })

  // effect 可以收集响应式对象的 in 操作
  test('should observe has operations', () => {
    let dummy
    const obj = reactive<{ prop?: string | number }>({ prop: 'value' })
    effect(() => (dummy = 'prop' in obj))

    expect(dummy).toBe(true)
    delete obj.prop
    expect(dummy).toBe(false)
    obj.prop = 12
    expect(dummy).toBe(true)
  })

  // effect 不应该重复收集依赖
  test('should not collect repeatedly dependencies', () => {
    const raw = { count: 10 }
    const obj = reactive(raw)
    const fnSpy = vi.fn(() => obj.count + obj.count + obj.count)

    effect(fnSpy)
    expect(fnSpy).toHaveBeenCalledTimes(1) // effect 触发第一次
    for (const effect of targetMap
      .get(raw as any)!
      .get('count')!
      .keys()) {
      expect(effect.deps.length).toBe(1)
    }

    obj.count = 20
    expect(fnSpy).toHaveBeenCalledTimes(2) // effect 触发第二次
    for (const effect of targetMap
      .get(raw as any)!
      .get('count')!
      .keys()) {
      expect(effect.deps.length).toBe(1)
    }
  })

  // effect 可以处理分支依赖
  test('should handle branch dependencies', () => {
    const raw = { flag: true, left: 'LEFT', right: 'RIGHT' }
    const obj = reactive(raw)
    const callback = () => (obj.flag ? obj.left : obj.right)

    effect(callback)
    check(['flag', 'left'], 2, callback)
    obj.flag = false
    check(['flag', 'right'], 2, callback)

    function check(keys: string[], keyCount: number, callback: () => any) {
      expect(targetMap !== undefined).toBe(true)

      let count = 0
      for (const [key, depsMap] of targetMap.get(raw as any)!.entries()) {
        expect(keys.includes(key.toString())).toBe(true)
        count++

        for (const [effect, trackId] of depsMap.entries()) {
          // console.log('effect === callback', effect.fn === callback)
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })

  test('should handle branch dependencies-2', () => {
    const raw = { flag: true, a: 'A', b: 'B', c: 'C' }
    const obj1 = reactive(raw)
    const callback1 = () => (obj1.flag ? obj1.a + obj1.b : obj1.c)

    effect(callback1)
    check(['flag', 'a', 'b'], 3, callback1)
    obj1.flag = false
    check(['flag', 'c'], 2, callback1)

    function check(keys: string[], keyCount: number, callback: () => any) {
      expect(targetMap !== undefined).toBe(true)

      let count = 0
      for (const [key, depsMap] of targetMap.get(raw as any)!.entries()) {
        expect(keys.includes(key.toString())).toBe(true)
        count++

        for (const [effect, trackId] of depsMap.entries()) {
          // console.log('effect === callback', effect.fn === callback)
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })

  test('should handle branch dependencies-3', () => {
    const raw = { flag: true, a: 'A', b: 'B', c: 'C' }
    const obj2 = reactive(raw)
    const callback2 = () => (obj2.flag ? obj2.a : obj2.b + obj2.c)

    effect(callback2)
    check(['flag', 'a'], 2, callback2)
    obj2.flag = false
    check(['flag', 'b', 'c'], 3, callback2)

    function check(keys: string[], keyCount: number, callback: () => any) {
      expect(targetMap !== undefined).toBe(true)

      let count = 0
      for (const [key, depsMap] of targetMap.get(raw as any)!.entries()) {
        expect(keys.includes(key.toString())).toBe(true)
        count++

        for (const [effect, trackId] of depsMap.entries()) {
          // console.log('effect === callback', effect.fn === callback)
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })

  test('should handle branch dependencies-4', () => {
    const raw = { flag: true, a: 'A', b: 'B', c: 'C' }
    const obj1 = reactive(raw)
    const callback1 = () => (obj1.flag ? obj1.a + obj1.b + obj1.c : obj1.b + obj1.c)

    effect(callback1)
    check(['flag', 'a', 'b', 'c'], 4, callback1)
    obj1.flag = false
    check(['flag', 'b', 'c'], 3, callback1)

    function check(keys: string[], keyCount: number, callback: () => any) {
      expect(targetMap !== undefined).toBe(true)

      let count = 0
      for (const [key, depsMap] of targetMap.get(raw as any)!.entries()) {
        expect(keys.includes(key.toString())).toBe(true)
        count++

        for (const [effect, trackId] of depsMap.entries()) {
          // console.log('effect === callback', effect.fn === callback)
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })

  // effect 调用时不收集依赖
  test('should not track dependencies when call effect', () => {
    const data = reactive({ count: 0 })

    effect(() => {
      data.count++
    })

    expect(data.count).toBe(1)
  })
})
