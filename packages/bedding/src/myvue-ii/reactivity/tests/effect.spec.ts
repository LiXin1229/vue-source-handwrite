import { describe, expect, test, vi } from 'vitest'
import { reactive, effect, targetMap } from '../index'

describe('reactivity/effect', () => {
  test('effect 创建时应该被调用一次', () => {
    const fnSpy = vi.fn(() => {})
    effect(fnSpy)
    expect(fnSpy).toHaveBeenCalledTimes(1)
  })

  test('effect 可以监视并响应多个基本属性', () => {
    let dummy
    const counter = reactive({ num1: 0, num2: 0 })
    effect(() => (dummy = counter.num1 + counter.num1 + counter.num2))

    expect(dummy).toBe(0)
    counter.num1 = 7
    expect(dummy).toBe(14)
    counter.num2 = 7
    expect(dummy).toBe(21)
  })

  test('多个 effect 可以同时监测同一个响应源', () => {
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

  test('effect 可以监视嵌套的响应式对象', () => {
    let dummy
    const counter = reactive({ nested: { num: 0 } })
    effect(() => (dummy = counter.nested.num))

    expect(dummy).toBe(0)
    counter.nested.num = 8
    expect(dummy).toBe(8)
  })

  test('effect 不应该重复收集依赖', () => {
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

  test('effect 可以处理分支依赖-1', () => {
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

        for (const effect of depsMap.keys()) {
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })

  test.only('effect 可以处理分支依赖-2', () => {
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

        for (const effect of depsMap.keys()) {
          expect(effect.fn).toBe(callback)
        }
      }
      expect(count).toBe(keyCount)
    }
  })
})
