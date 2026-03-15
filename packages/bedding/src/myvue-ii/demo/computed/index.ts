import { computed, effect, ref } from '../../index'

// const num = ref(10)

// const double = computed(() => {
//   console.log('触发 getter')
//   return num.value * 2
// })

// console.log('getter 未执行')
// console.log(double.value)
// console.log('getter 执行 1 次')

// num.value = 20

// console.log('getter 执行 1 次')
// console.log(double.value)
// console.log('getter 执行 2 次')

const num = ref(0)
const c1 = computed(() => {
  console.log('c1 getter 执行')
  return num.value
})
const c2 = computed(() => {
  console.log('c2 getter 执行')
  return c1.value + 1
})

effect(() => {
  console.log('effect 执行')
  c2.value
})
num.value++
console.log(c2.value)
num.value = 1
