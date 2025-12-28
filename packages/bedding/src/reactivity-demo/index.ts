import { reactive, effect, targetMap, ref } from './src'
export * from './src/index'

export const main = () => {
  // testRepeatTrack()
  // testTrack()
  // testConditionTrack1()
  // testConditionTrack2()
  // testInfiniteLoop()
  testRef()
}

const testNesting = () => {
  const data = reactive({
    name: 'isomer',
    count: 1,
  })

  effect(outer)

  function outer() {
    console.log('[effect] data.name: ', data.name)
    // console.log('[effect] data.count: ', data.count)

    effect(inner)
  }

  function inner() {
    console.log('[effect] data.count: ', data.count)
  }
}

const testRepeatTrack = () => {
  const raw = {
    a: 'a',
    b: 'b',
    c: 'c',
  }

  const data = reactive(raw)

  effect(() => {
    console.log(data.a + data.a + data.a + data.b)
  })

  // console.log('targetMap: ', targetMap.get(raw))
}

const testTrack = () => {
  const raw = {
    flag: true,
    left: 'left',
    right: 'right',
  }

  const data = reactive(raw)

  effect(() => {
    console.log(data.flag, data.left, data.right)
  })

  effect(() => {
    console.log(data.flag, data.left)
  })

  // console.log('targetMap: ', targetMap.get(raw))
}

const testConditionTrack1 = () => {
  const raw = {
    flag: true,
    left: 'left',
    right: 'right',
  }

  const data = reactive(raw)

  effect(() => {
    data.flag ? data.left : data.right
  })

  console.log(`--- (before) targetMap ---`)
  // console.log(targetMap.get(raw))
  data.flag = false
  console.log(`--- (after) targetMap ---`)
  // console.log(targetMap.get(raw))
}

const testConditionTrack2 = () => {
  const raw = {
    flag: true,
    a: 'a',
    b: 'b',
    c: 'c',
  }

  const data = reactive(raw)

  effect(() => {
    data.flag ? data.a + data.b + data.c : data.a + data.c
  })

  console.log(`--- (before) targetMap ---`)
  // console.log(targetMap.get(raw))
  data.flag = false
  console.log(`--- (after) targetMap ---`)
  // console.log(targetMap.get(raw))
}

const testInfiniteLoop = () => {
  const raw = {
    count: 1,
  }

  const data = reactive(raw)

  effect(() => {
    data.count++
  })
}

const testRef = () => {
  const showDialog = ref(false)
  effect(() => {
    console.log(showDialog.value)
  })
  effect(() => {
    console.log(showDialog.value)
  })
}
