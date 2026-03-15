import { effect, ref } from '../../index'

const num = ref(10)

effect(() => {
  console.log(num.value)
})

num.value = 20 // 执行 effect
num.value = 20 // 不执行 effect
num.value = 20 // 不执行 effect
