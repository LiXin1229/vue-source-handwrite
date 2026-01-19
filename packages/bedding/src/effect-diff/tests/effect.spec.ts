import { effect, reactive, targetMap } from '../src'
import { test, expect, vi } from 'vitest'

test('test1', () => {
  const data = reactive({
    flag: true,
    a: 'A',
    b: 'B',
    c: 'C',
  })
  effect(() => {
    data.a + data.b + data.c
  })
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
        console.log('effect === callback', effect.fn === callback)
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
        console.log('effect === callback', effect.fn === callback)
        expect(effect.fn).toBe(callback)
      }
    }
    expect(count).toBe(keyCount)
  }
})
