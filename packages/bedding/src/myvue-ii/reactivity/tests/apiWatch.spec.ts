import { describe, expect, it, test, vi } from 'vitest'
import { computed, reactive, ref, watch, watchEffect } from '../../index'
import { nextTick } from '../../runtime-core'

// function nextTick() {}
function sleep() {
  return new Promise((resolve) => setTimeout(resolve))
}

describe('api: watch', () => {
  // test('effect', async () => {
  //   const state = reactive({ count: 0 })
  //   let dummy
  //   watchEffect(() => {
  //     dummy = state.count
  //   })
  //   expect(dummy).toBe(0)

  //   state.count++
  //   await nextTick()
  //   expect(dummy).toBe(1)
  // })

  describe('source 为函数', () => {
    // const num = ref(20)
    // watch(() => num.value, (val, oldVal) => {})
    test('监听 ref(基本类型)', async () => {
      const num = ref(10)
      let dummy
      watch(
        () => num.value,
        (val, oldVal) => {
          dummy = [val, oldVal]
        }
      )
      num.value++
      await nextTick()
      expect(dummy).toMatchObject([11, 10])
    })

    // const data = ref({ count: 20 })
    // watch(() => data.value, (val) => {}, { deep: true })
    test('监听整个 ref(引用类型)', async () => {
      const data = ref({
        count: 20,
      })
      let dummy
      watch(
        () => data.value,
        (val, oldVal) => {
          // console.log('callback')
          dummy = [val.count, oldVal.count]
        },
        {
          deep: true,
        }
      )
      // data.value = { count: 21 } // 这样可以触发更新，这和上一个测试是相同情况
      data.value.count++
      await nextTick()
      expect(dummy).toMatchObject([21, 21]) // 监听的是整个对象时 val 和 oldVal 是同一引用
    })

    // const data = ref({ count: 30 })
    // watch(() => data.value.count, (val, oldVal) => {})
    test('监听 ref(引用类型) 的一个属性', async () => {
      const data = ref({
        count: 30,
      })
      let dummy
      watch(
        () => data.value.count,
        (val, oldVal) => {
          dummy = [val, oldVal]
        }
      )
      data.value.count++
      await nextTick()
      expect(dummy).toMatchObject([31, 30])
    })

    // const data = reactive({ count: 40 })
    // watch(() => data.count, (val, oldVal) => {})
    // 注意：watch(() => data, () => {}) 需要开启 deep:true，但不建议这样用
    test('监听 reactive 对象的属性', async () => {
      const data = reactive({
        count: 40,
      })
      let dummy
      watch(
        () => data.count,
        (val, oldVal) => {
          dummy = [val, oldVal]
        }
      )
      data.count++
      await nextTick()
      expect(dummy).toMatchObject([41, 40])
    })
  })

  describe('source 为 reactive 或 ref', () => {
    test('监听 ref(基本类型)', async () => {
      const num = ref(10)
      let dummy
      watch(num, (val, oldVal) => {
        dummy = [val, oldVal]
      })
      num.value++
      await nextTick()
      expect(dummy).toMatchObject([11, 10])
    })

    test('监听 ref(引用类型)', async () => {
      const data = ref({
        count: 20,
      })
      let dummy
      watch(
        data,
        (val, oldVal) => {
          dummy = [val.count, oldVal.count]
        },
        {
          deep: true,
        }
      )
      data.value.count++
      await nextTick()
      expect(dummy).toMatchObject([21, 21])
    })

    test('监听 reactive', async () => {
      const data = reactive({
        count: 30,
      })
      let dummy
      watch(data, (val, oldVal) => {
        dummy = [val.count, oldVal.count]
      })
      data.count++
      await nextTick()
      expect(dummy).toMatchObject([31, 31])
    })
  })

  describe('source 为数组', () => {
    test('监听(ref, reactive, 函数)数组', async () => {
      const num = ref(10)
      const data1 = ref({
        count: 20,
      })
      const data2 = reactive({
        count: 30,
      })
      let dummy
      let oDummy
      watch(
        [num, () => data1.value.count, () => data2.count],
        ([num, count1, count2], [oNum, oCount1, oCount2]) => {
          dummy = [num, count1, count2]
          oDummy = [oNum, oCount1, oCount2]
        }
      )
      num.value = 20
      await nextTick()
      expect(dummy).toMatchObject([20, 20, 30])
      expect(oDummy).toMatchObject([10, 20, 30])
    })

    test('监听 ref(无初始值) 数组', async () => {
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
      await nextTick()
      expect(called).toBe(true)
    })
  })

  describe('watch 配置项', () => {
    describe('immediate', () => {
      test('{ immediate: true }', async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { immediate: true })
        expect(cb).toHaveBeenCalledTimes(1)
        count.value++
        await nextTick()
        expect(cb).toHaveBeenCalledTimes(2)
      })
    })

    describe('flush', () => {
      test(`{ flush: 'pre' }`, async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { flush: 'pre' })
        expect(cb).toHaveBeenCalledTimes(0)

        count.value++
        expect(cb).toHaveBeenCalledTimes(0)

        await nextTick()
        expect(cb).toHaveBeenCalledTimes(1)
      })

      test(`{ flush: 'post' }`, async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { flush: 'post' })
        expect(cb).toHaveBeenCalledTimes(0)

        count.value++
        expect(cb).toHaveBeenCalledTimes(0)

        await nextTick()
        expect(cb).toHaveBeenCalledTimes(1)
      })

      // 目前未实现组件的生命周期，这里暂时通过回调执行的先后顺序判断功能的实现
      test(`{ flush: 'pre' } 的回调在 { flush: 'post' } 的回调之前`, async () => {
        const count = ref(0)
        const order: string[] = []

        watch(
          () => count.value,
          () => order.push('post'),
          { flush: 'post' }
        )
        watch(
          () => count.value,
          () => order.push('pre'),
          { flush: 'pre' }
        )

        count.value++
        expect(order).toHaveLength(0)

        await nextTick()
        expect(order).toEqual(['pre', 'post'])
      })

      test(`{ flush: 'sync' }`, async () => {
        const count = ref(0)
        const cb = vi.fn()
        watch(() => count.value, cb, { flush: 'sync' })
        expect(cb).toHaveBeenCalledTimes(0)

        count.value++
        expect(cb).toHaveBeenCalledTimes(1)

        count.value++
        expect(cb).toHaveBeenCalledTimes(2)
      })
    })

    describe('deep', () => {
      test('默认不开启 deep，深层对象修改不触发', async () => {
        const obj = ref({
          a: {
            b: 0,
          },
        })
        const cb = vi.fn()
        watch(obj, cb)
        obj.value.a.b = 1
        await nextTick()
        expect(cb).toHaveBeenCalledTimes(0)
      })

      test('开启 deep，深层对象修改触发', async () => {
        const obj = ref({
          a: {
            b: 0,
          },
        })
        let dummy
        watch(
          obj,
          (newVal) => {
            dummy = newVal.a.b
          },
          { deep: true }
        )
        obj.value.a.b = 1
        await nextTick()
        expect(dummy).toBe(1)
      })

      test('开启 deep，数组元素修改触发', async () => {
        const arr = ref([{ id: 1, name: 'test' }])
        let dummy
        watch(
          arr,
          (val) => {
            dummy = val[0].name
          },
          { deep: true }
        )
        arr.value[0].name = 'updated'
        await nextTick()
        expect(dummy).toBe('updated')
      })
    })
  })

  // test('', () => {
  //     const data = reactive({
  //       count: 1,
  //     })
  //     watch(
  //       () => data.count,
  //       (val, oldVal) => {
  //         console.log(`watch 回调执行  val: ${val}, oldVal: ${oldVal}`)
  //       }
  //     )
  //     console.log('watch 回调未执行')
  //     console.log('count: ' + data.count++)
  //   })

  test('should not fire if watched getter result did not change', async () => {
    const spy = vi.fn((newValue, oldValue) => {
      ;[newValue, oldValue]
    })
    const n = ref(0)
    watch(() => n.value % 2, spy)

    n.value++
    await nextTick()
    expect(spy).toBeCalledTimes(1)

    n.value += 2
    await nextTick()
    // should not be called again because getter result did not change
    expect(spy).toBeCalledTimes(1)
  })

  test('watching single source: computed ref', async () => {
    const count = ref(0)
    const plus = computed(() => count.value + 1)
    let dummy
    watch(
      () => plus.value,
      (count, prevCount) => {
        dummy = [count, prevCount]
        // assert types
        count + 1
        if (prevCount) {
          prevCount + 1
        }
      }
    )
    count.value++
    await nextTick()
    expect(dummy).toMatchObject([2, 1])
  })

  test('watching primitive with deep: true', async () => {
    const count = ref(0)
    let dummy
    watch(
      () => count.value,
      (c, prevCount) => {
        dummy = [c, prevCount]
      },
      {
        deep: true,
      }
    )
    count.value++
    await nextTick()
    expect(dummy).toMatchObject([1, 0])
  })

  // test('directly watching reactive object (with automatic deep: true)', async () => {
  //   const src = reactive({
  //     count: 0,
  //   })
  //   let dummy
  //   watch(
  //     src,
  //     (val) => {
  //       dummy = val.count
  //     },
  //     {
  //       deep: true,
  //     }
  //   )
  //   src.count++
  //   await nextTick()
  //   expect(dummy).toBe(1)
  // })
})
