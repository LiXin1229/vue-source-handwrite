import { describe, expect, test, vi } from 'vitest'
import { ref, effect, reactive, watch, computed, watchEffect } from '../src'

describe('api: watch', () => {
  test('watch reactiveObj', async () => {
    const state = reactive({ count: 0 })
    let dummyOld
    let dummyNew

    const spy = vi.fn((newVal, oldVal) => {
      dummyOld = oldVal.count // 只读快照
      dummyNew = newVal.count // 只读快照
    })

    watch(state, spy, { deep: false }) // deep: false 无效
    expect(spy).toBeCalledTimes(0)

    state.count++
    await Promise.resolve()
    expect(spy).toBeCalledTimes(1)
    expect(dummyOld).toBe(1)
    expect(dummyNew).toBe(1)

    state.count++
    await Promise.resolve()
    expect(spy).toBeCalledTimes(2)
    expect(dummyOld).toBe(2)
    expect(dummyNew).toBe(2)
  })

  test('watch () => reactiveObj.property', async () => {
    const state = reactive({ count: 0 })
    let dummyOld
    let dummyNew

    const spy = vi.fn((newVal, oldVal) => {
      dummyOld = oldVal
      dummyNew = newVal
    })

    watch(() => state.count, spy)
    expect(spy).toBeCalledTimes(0)

    state.count++
    await Promise.resolve()
    expect(spy).toBeCalledTimes(1)
    expect(dummyOld).toBe(0)
    expect(dummyNew).toBe(1)

    state.count++
    await Promise.resolve()
    expect(spy).toBeCalledTimes(2)
    expect(dummyOld).toBe(1)
    expect(dummyNew).toBe(2)
  })

  test('watching single source: getter', async () => {
    const state = reactive({ count: 0 })
    let dummy
    watch(
      () => state.count,
      (count, prevCount) => {
        dummy = [count, prevCount]
        // assert types
        count + 1
        if (prevCount) {
          prevCount + 1
        }
      }
    )
    state.count++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 0])
  })

  test('watching single source: ref', async () => {
    const count = ref(0)
    let dummy
    watch(count, (count, prevCount) => {
      dummy = [count, prevCount]
      // assert types
      count + 1
      if (prevCount) {
        prevCount + 1
      }
    })

    count.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 0])
  })

  // test('should not fire if watched getter result did not change', async () => {
  //   const spy = vi.fn((newValue, oldValue) => {
  //     console.log([newValue, oldValue])
  //     // ;[newValue, oldValue]
  //   })
  //   const n = ref(0)
  //   watch(() => n.value % 2, spy)

  //   n.value++
  //   await Promise.resolve()
  //   expect(spy).toBeCalledTimes(1)

  //   n.value += 2
  //   await Promise.resolve()
  //   // should not be called again because getter result did not change
  //   expect(spy).toBeCalledTimes(1)
  // })

  test('watching single source: computed ref', async () => {
    const count = ref(0)
    const plus = computed(() => count.value + 1)
    let dummy
    watch(plus, (count, prevCount) => {
      dummy = [count, prevCount]
      // assert types
      count + 1
      if (prevCount) {
        prevCount + 1
      }
    })
    count.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([2, 1])
  })

  // ref 包裹对象 —— 需要 { deep: true }
  test('should deeply watch ref with { deep: true }', () => {
    let dummyNew: any

    const objRef = ref({
      config: {
        theme: 'light',
      },
    })

    watch(
      objRef,
      (newVal) => {
        dummyNew = newVal
      },
      { deep: true }
    ) // 必须开启 deep

    // 修改嵌套属性
    objRef.value.config.theme = 'dark'
    expect(dummyNew.config.theme).toBe('dark')
  })

  test('watching primitive with deep: true', async () => {
    const count = ref(0)
    let dummy
    watch(
      count,
      (c, prevCount) => {
        dummy = [c, prevCount]
      },
      {
        deep: true,
      }
    )
    count.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 0])
  })

  test('watching multiple sources: [ref1, ref2]', async () => {
    const count1 = ref(0)
    const count2 = ref(20)

    let dummy // [1, 21], [1, 20]
    watch([count1, count2], (vals, oldVals) => {
      dummy = [vals, oldVals]
    })

    count1.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([
      [1, 20],
      [0, 20],
    ])

    count2.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([
      [1, 21],
      [1, 20],
    ])
  })

  test('watching multiple sources: [() => ref1.value, () => ref2.value]', async () => {
    const count1 = ref(0)
    const count2 = ref(20)

    let dummy // [1, 21], [1, 20]
    watch([() => count1.value, () => count2.value], (vals, oldVals) => {
      dummy = [vals, oldVals]
    })

    count1.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([
      [1, 20],
      [0, 20],
    ])

    count2.value++
    await Promise.resolve()
    expect(dummy).toMatchObject([
      [1, 21],
      [1, 20],
    ])
  })

  test('watching multiple sources: [reactive1, reactive2]', async () => {
    const state1 = reactive({ count: 0, name: 'test' })
    const state2 = reactive({ count: 20 })

    let dummy
    watch([state1, state2], (vals) => {
      dummy = vals.map((s) => s.count)
    })

    state1.count++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 20])

    state2.count++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 21])
  })

  test('watching multiple sources: [() => reactive1.property, () => reactive2.property]', async () => {
    const state1 = reactive({ count: 0 })
    const state2 = reactive({ count: 20 })

    let dummy
    watch(
      [() => state1.count, () => state2.count],
      ([count1, count2]) => {
        dummy = [count1, count2]
      },
      { immediate: true }
    )
    expect(dummy).toMatchObject([0, 20])

    state1.count++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 20])

    state2.count++
    await Promise.resolve()
    expect(dummy).toMatchObject([1, 21])
  })

  test('watching multiple sources: undefined initial values and immediate: true', async () => {
    const a = ref()
    const b = ref()
    let called = false
    watch(
      [a, b],
      ([newA, newB], [oldA, oldB]) => {
        called = true
        expect([newA, newB]).toMatchObject([undefined, undefined])
        expect([oldA, oldB]).toMatchObject([undefined, undefined])
      },
      { immediate: true }
    )
    await Promise.resolve()
    expect(called).toBe(true)
  })

  test('watchEffect', async () => {
    const state = reactive({ count: 0 })
    let dummy
    watchEffect(() => {
      dummy = state.count
    })
    expect(dummy).toBe(0)

    state.count++
    await Promise.resolve()
    expect(dummy).toBe(1)
  })

  test('stopping the watcher (effect)', async () => {
    const state = reactive({ count: 0 })
    let dummy
    const stop = watchEffect(() => {
      dummy = state.count
    })
    expect(dummy).toBe(0)

    stop()
    state.count++
    await Promise.resolve()
    // should not update
    expect(dummy).toBe(0)
  })

  test('stopping the watcher (with source)', async () => {
    const state = reactive({ count: 0 })
    let dummy
    const stop = watch(
      () => state.count,
      (count) => {
        dummy = count
      }
    )

    state.count++
    await Promise.resolve()
    expect(dummy).toBe(1)

    stop()
    state.count++
    await Promise.resolve()
    // should not update
    expect(dummy).toBe(1)
  })

  test.skip('cleanup registration (effect)', async () => {
    const state = reactive({ count: 0 })
    const cleanup = vi.fn()
    let dummy
    const stop = watchEffect((onCleanup) => {
      onCleanup(cleanup)
      dummy = state.count
    })
    expect(dummy).toBe(0)

    state.count++
    await Promise.resolve()
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(dummy).toBe(1)

    stop()
    expect(cleanup).toHaveBeenCalledTimes(2)
  })

  test('cleanup registration (with source)', async () => {
    const count = ref(0)
    const cleanup = vi.fn()
    let dummy
    const stop = watch(count, (count, prevCount, onCleanup) => {
      onCleanup(cleanup)
      dummy = count
    })

    count.value++
    await Promise.resolve()
    expect(cleanup).toHaveBeenCalledTimes(0)
    expect(dummy).toBe(1)

    count.value++
    await Promise.resolve()
    expect(cleanup).toHaveBeenCalledTimes(1)
    expect(dummy).toBe(2)

    stop()
    expect(cleanup).toHaveBeenCalledTimes(2)
  })
})
