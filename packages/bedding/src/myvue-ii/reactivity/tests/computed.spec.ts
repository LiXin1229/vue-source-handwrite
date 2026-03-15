import { describe, expect, test, vi } from 'vitest'
import { computed, effect, reactive, ref } from '../index'

describe('reactivity/computed', () => {
  test('依赖更新计算新值', () => {
    const value = reactive<{ foo?: number }>({})
    const cValue = computed(() => value.foo)
    expect(cValue.value).toBe(undefined)
    value.foo = 1
    expect(cValue.value).toBe(1)
  })

  test('惰性计算', () => {
    const value = reactive<{ foo?: number }>({})
    const getter = vi.fn(() => value.foo)
    const cValue = computed(getter)

    // 初始化时不执行 getter (effect)
    expect(getter).not.toHaveBeenCalled()

    expect(cValue.value).toBe(undefined)
    expect(getter).toHaveBeenCalledTimes(1)

    // 重复取值不重复执行
    cValue.value
    expect(getter).toHaveBeenCalledTimes(1)

    // 依赖更新，computed 的 effect 标记为 dirty
    value.foo = 1
    expect(getter).toHaveBeenCalledTimes(1)

    // computed 的 effect 标记为 dirty，读取 computed 时重新执行其 effect
    expect(cValue.value).toBe(1)
    expect(getter).toHaveBeenCalledTimes(2)

    // 不为 dirty，effect 不执行
    cValue.value
    expect(getter).toHaveBeenCalledTimes(2)
  })

  test('computed 可被 effect 收集为依赖并触发 effect', () => {
    const value = reactive<{ foo?: number }>({})
    const cValue = computed(() => value.foo)
    let dummy
    effect(() => {
      dummy = cValue.value
    })
    expect(dummy).toBe(undefined)
    value.foo = 1 // 触发 value 的依赖 -> ComputedRef.effect 标记为 dirty -> ComputedRef 的依赖触发 -> effect 第二次执行 -> ComputedRef.effect 执行
    expect(dummy).toBe(1)
  })

  test('链式 computed', () => {
    const value = reactive({ foo: 0 })
    const c1 = computed(() => value.foo)
    const c2 = computed(() => c1.value + 1)
    expect(c2.value).toBe(1)
    expect(c1.value).toBe(0)
    value.foo++
    expect(c2.value).toBe(2)
    expect(c1.value).toBe(1)
  })

  test('链式 computed 可以触发 effect', () => {
    const value = reactive({ foo: 0 })
    const getter1 = vi.fn(() => value.foo)
    const getter2 = vi.fn(() => c1.value + 1)
    const c1 = computed(getter1)
    const c2 = computed(getter2)

    let dummy
    effect(() => {
      dummy = c2.value
    })
    expect(dummy).toBe(1)
    expect(getter1).toHaveBeenCalledTimes(1)
    expect(getter2).toHaveBeenCalledTimes(1)
    value.foo++
    expect(dummy).toBe(2)
    expect(getter1).toHaveBeenCalledTimes(2)
    expect(getter2).toHaveBeenCalledTimes(2)
  })

  test('支持 setter', () => {
    const n = ref(1)
    const plusOne = computed({
      get: () => n.value + 1,
      set: (val) => {
        n.value = val - 1
      },
    })

    expect(plusOne.value).toBe(2)
    n.value++
    expect(plusOne.value).toBe(3)

    plusOne.value = 0
    expect(n.value).toBe(-1)
  })

  test('should trigger by the second computed that maybe dirty', () => {
    const cSpy = vi.fn()

    const src1 = ref(0)
    const src2 = ref(0)
    const c1 = computed(() => src1.value)
    const c2 = computed(() => (src1.value % 2) + src2.value)
    const c3 = computed(() => {
      cSpy()
      c1.value
      c2.value
    })

    c3.value
    src1.value = 2
    c3.value
    expect(cSpy).toHaveBeenCalledTimes(2)
    src2.value = 1
    c3.value
    expect(cSpy).toHaveBeenCalledTimes(3)
  })

  test('should trigger effect w/ setter', () => {
    const n = ref(1)
    const plusOne = computed({
      get: () => n.value + 1,
      set: (val) => {
        n.value = val - 1
      },
    })

    let dummy
    effect(() => {
      dummy = n.value
    })
    expect(dummy).toBe(1)

    plusOne.value = 0
    expect(dummy).toBe(-1)
  })

  // test('', () => {
  //   const num = ref(0)
  //   const cValue = computed(() => {
  //     console.log('computed getter 执行')
  //     return num.value
  //   })

  //   effect(() => {
  //     console.log('effect 执行')
  //     cValue.value
  //   })
  //   num.value++
  //   console.log(cValue.value)
  // })
})
