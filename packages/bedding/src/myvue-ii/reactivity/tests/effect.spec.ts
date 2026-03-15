import { describe, expect, it, test, vi } from 'vitest'
import { reactive, effect, targetMap, toRaw } from '../index'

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

  test('effect 可以处理分支依赖-2', () => {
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

  describe('源码中的测试', () => {
    it('should observe inherited property accessors', () => {
      let dummy, parentDummy, hiddenValue: any
      const obj = reactive<{ prop?: number }>({})
      const parent = reactive({
        set prop(value) {
          hiddenValue = value
        },
        get prop() {
          return hiddenValue
        },
      })
      Object.setPrototypeOf(obj, parent)
      effect(() => (dummy = obj.prop))
      effect(() => (parentDummy = parent.prop))

      expect(dummy).toBe(undefined)
      expect(parentDummy).toBe(undefined)
      obj.prop = 4
      expect(dummy).toBe(4)
      // this doesn't work, should it?
      // expect(parentDummy).toBe(4)
      parent.prop = 2
      expect(dummy).toBe(2)
      expect(parentDummy).toBe(2)
    })

    it('should observe function call chains', () => {
      let dummy
      const counter = reactive({ num: 0 })
      effect(() => (dummy = getNum()))

      function getNum() {
        return counter.num
      }

      expect(dummy).toBe(0)
      counter.num = 2
      expect(dummy).toBe(2)
    })

    it('should support manipulating an array while observing symbol keyed properties', () => {
      const key = Symbol()
      let dummy
      const array: any = reactive([1, 2, 3])
      effect(() => (dummy = array[key]))

      expect(dummy).toBe(undefined)
      array.pop()
      array.shift()
      array.splice(0, 1)
      expect(dummy).toBe(undefined)
      array[key] = 'value'
      array.length = 0
      expect(dummy).toBe('value')
    })

    it('should observe function valued properties', () => {
      const oldFunc = () => {}
      const newFunc = () => {}

      let dummy
      const obj = reactive({ func: oldFunc })
      effect(() => (dummy = obj.func))

      expect(dummy).toBe(oldFunc)
      obj.func = newFunc
      expect(dummy).toBe(newFunc)
    })

    it('should observe chained getters relying on this', () => {
      const obj = reactive({
        a: 1,
        get b() {
          return this.a
        },
      })

      let dummy
      effect(() => (dummy = obj.b))
      expect(dummy).toBe(1)
      obj.a++
      expect(dummy).toBe(2)
    })

    it('should observe methods relying on this', () => {
      const obj = reactive({
        a: 1,
        b() {
          return this.a
        },
      })

      let dummy
      effect(() => (dummy = obj.b()))
      expect(dummy).toBe(1)
      obj.a++
      expect(dummy).toBe(2)
    })

    it('should not observe set operations without a value change', () => {
      let hasDummy, getDummy
      const obj = reactive({ prop: 'value' })

      const getSpy = vi.fn(() => (getDummy = obj.prop))
      const hasSpy = vi.fn(() => (hasDummy = 'prop' in obj))
      effect(getSpy)
      effect(hasSpy)

      expect(getDummy).toBe('value')
      expect(hasDummy).toBe(true)
      obj.prop = 'value'
      expect(getSpy).toHaveBeenCalledTimes(1)
      expect(hasSpy).toHaveBeenCalledTimes(1)
      expect(getDummy).toBe('value')
      expect(hasDummy).toBe(true)
    })

    it('should not observe raw mutations', () => {
      let dummy
      const obj = reactive<{ prop?: string }>({})
      effect(() => (dummy = toRaw(obj).prop))

      expect(dummy).toBe(undefined)
      obj.prop = 'value'
      expect(dummy).toBe(undefined)
    })

    it('should not be triggered by raw mutations', () => {
      let dummy
      const obj = reactive<{ prop?: string }>({})
      effect(() => (dummy = obj.prop))

      expect(dummy).toBe(undefined)
      toRaw(obj).prop = 'value'
      expect(dummy).toBe(undefined)
    })

    it('should not be triggered by inherited raw setters', () => {
      let dummy, parentDummy, hiddenValue: any
      const obj = reactive<{ prop?: number }>({})
      const parent = reactive({
        set prop(value) {
          hiddenValue = value
        },
        get prop() {
          return hiddenValue
        },
      })
      Object.setPrototypeOf(obj, parent)
      effect(() => (dummy = obj.prop))
      effect(() => (parentDummy = parent.prop))

      expect(dummy).toBe(undefined)
      expect(parentDummy).toBe(undefined)
      toRaw(obj).prop = 4
      expect(dummy).toBe(undefined)
      expect(parentDummy).toBe(undefined)
    })

    // 应避免隐式无限递归循环本身
    it('should avoid implicit infinite recursive loops with itself', () => {
      const counter = reactive({ num: 0 })

      const counterSpy = vi.fn(() => counter.num++)
      effect(counterSpy)
      expect(counter.num).toBe(1)
      expect(counterSpy).toHaveBeenCalledTimes(1)
      counter.num = 4
      expect(counter.num).toBe(5)
      expect(counterSpy).toHaveBeenCalledTimes(2)
    })

    it('should allow explicitly recursive raw function loops', () => {
      const counter = reactive({ num: 0 })
      const numSpy = vi.fn(() => {
        counter.num++
        if (counter.num < 10) {
          numSpy()
        }
      })
      effect(numSpy)
      expect(counter.num).toEqual(10)
      expect(numSpy).toHaveBeenCalledTimes(10)
    })

    it('should avoid infinite loops with other effects', () => {
      const nums = reactive({ num1: 0, num2: 1 })

      const spy1 = vi.fn(() => (nums.num1 = nums.num2))
      const spy2 = vi.fn(() => (nums.num2 = nums.num1))
      effect(spy1)
      effect(spy2)
      expect(nums.num1).toBe(1)
      expect(nums.num2).toBe(1)
      expect(spy1).toHaveBeenCalledTimes(1)
      expect(spy2).toHaveBeenCalledTimes(1)
      nums.num2 = 4
      expect(nums.num1).toBe(4)
      expect(nums.num2).toBe(4)
      expect(spy1).toHaveBeenCalledTimes(2)
      expect(spy2).toHaveBeenCalledTimes(2)
      nums.num1 = 10
      expect(nums.num1).toBe(10)
      expect(nums.num2).toBe(10)
      expect(spy1).toHaveBeenCalledTimes(3)
      expect(spy2).toHaveBeenCalledTimes(3)
    })

    it('should return a new reactive version of the function', () => {
      function greet() {
        return 'Hello World'
      }
      const effect1 = effect(greet)
      const effect2 = effect(greet)
      expect(typeof effect1).toBe('function')
      expect(typeof effect2).toBe('function')
      expect(effect1).not.toBe(greet)
      expect(effect1).not.toBe(effect2)
    })

    it('should discover new branches while running automatically', () => {
      let dummy
      const obj = reactive({ prop: 'value', run: false })

      const conditionalSpy = vi.fn(() => {
        dummy = obj.run ? obj.prop : 'other'
      })
      effect(conditionalSpy)

      expect(dummy).toBe('other')
      expect(conditionalSpy).toHaveBeenCalledTimes(1)
      obj.prop = 'Hi'
      expect(dummy).toBe('other')
      expect(conditionalSpy).toHaveBeenCalledTimes(1)
      obj.run = true
      expect(dummy).toBe('Hi')
      expect(conditionalSpy).toHaveBeenCalledTimes(2)
      obj.prop = 'World'
      expect(dummy).toBe('World')
      expect(conditionalSpy).toHaveBeenCalledTimes(3)
    })

    it('should discover new branches when running manually', () => {
      let dummy
      let run = false
      const obj = reactive({ prop: 'value' })
      const runner = effect(() => {
        dummy = run ? obj.prop : 'other'
      })

      expect(dummy).toBe('other')
      runner()
      expect(dummy).toBe('other')
      run = true
      runner()
      expect(dummy).toBe('value')
      obj.prop = 'World'
      expect(dummy).toBe('World')
    })

    it('should not be triggered by mutating a property, which is used in an inactive branch', () => {
      let dummy
      const obj = reactive({ prop: 'value', run: true })

      const conditionalSpy = vi.fn(() => {
        dummy = obj.run ? obj.prop : 'other'
      })
      effect(conditionalSpy)

      expect(dummy).toBe('value')
      expect(conditionalSpy).toHaveBeenCalledTimes(1)
      obj.run = false
      expect(dummy).toBe('other')
      expect(conditionalSpy).toHaveBeenCalledTimes(2)
      obj.prop = 'value2'
      expect(dummy).toBe('other')
      expect(conditionalSpy).toHaveBeenCalledTimes(2)
    })

    it('should handle deep effect recursion using cleanup fallback', () => {
      const results = reactive([0])
      const effects: { fx: () => any; index: number }[] = []
      for (let i = 1; i < 40; i++) {
        ;((index) => {
          const fx = effect(() => {
            results[index] = results[index - 1] * 2
          })
          effects.push({ fx, index })
        })(i)
      }

      expect(results[39]).toBe(0)
      results[0] = 1
      expect(results[39]).toBe(Math.pow(2, 39))
    })

    it('should not run multiple times for a single mutation', () => {
      let dummy
      const obj = reactive<Record<string, number>>({})
      const fnSpy = vi.fn(() => {
        for (const key in obj) {
          dummy = obj[key]
        }
        dummy = obj.prop
      })
      effect(fnSpy)

      expect(fnSpy).toHaveBeenCalledTimes(1)
      obj.prop = 16
      expect(dummy).toBe(16)
      expect(fnSpy).toHaveBeenCalledTimes(2)
    })

    it('should allow nested effects', () => {
      const nums = reactive({ num1: 0, num2: 1, num3: 2 })
      const dummy: any = {}

      const childSpy = vi.fn(() => (dummy.num1 = nums.num1))
      const childeffect = effect(childSpy)
      const parentSpy = vi.fn(() => {
        dummy.num2 = nums.num2
        childeffect()
        dummy.num3 = nums.num3
      })
      effect(parentSpy)

      expect(dummy).toEqual({ num1: 0, num2: 1, num3: 2 })
      expect(parentSpy).toHaveBeenCalledTimes(1)
      expect(childSpy).toHaveBeenCalledTimes(2)
      // this should only call the childeffect
      nums.num1 = 4
      expect(dummy).toEqual({ num1: 4, num2: 1, num3: 2 })
      expect(parentSpy).toHaveBeenCalledTimes(1)
      expect(childSpy).toHaveBeenCalledTimes(3)
      // this calls the parenteffect, which calls the childeffect once
      nums.num2 = 10
      expect(dummy).toEqual({ num1: 4, num2: 10, num3: 2 })
      expect(parentSpy).toHaveBeenCalledTimes(2)
      expect(childSpy).toHaveBeenCalledTimes(4)
      // this calls the parenteffect, which calls the childeffect once
      nums.num3 = 7
      expect(dummy).toEqual({ num1: 4, num2: 10, num3: 7 })
      expect(parentSpy).toHaveBeenCalledTimes(3)
      expect(childSpy).toHaveBeenCalledTimes(5)
    })

    it('scheduler', () => {
      let dummy
      let run: any
      const scheduler = vi.fn(() => {
        run = runner
      })
      const obj = reactive({ foo: 1 })
      const runner = effect(
        () => {
          dummy = obj.foo
        },
        { scheduler }
      )
      expect(scheduler).not.toHaveBeenCalled()
      expect(dummy).toBe(1)
      // should be called on first trigger
      obj.foo++
      expect(scheduler).toHaveBeenCalledTimes(1)
      // should not run yet
      expect(dummy).toBe(1)
      // manually run
      run()
      // should have run
      expect(dummy).toBe(2)
    })

    it('lazy', () => {
      const obj = reactive({ foo: 1 })
      let dummy
      const runner = effect(() => (dummy = obj.foo), { lazy: true })
      expect(dummy).toBe(undefined)

      expect(runner()).toBe(1)
      expect(dummy).toBe(1)
      obj.foo = 2
      expect(dummy).toBe(2)
    })
  })
})
