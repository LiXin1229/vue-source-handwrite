import { effect, reactive } from '../../reactivity'

const div = document.querySelector('.div') as HTMLDivElement

// 试想有一个函数可以捕获依赖的变量, 当变量被修改后, 自动执行回调函数
const count = reactive({
  value: 1,
})

effect(() => {
  div.innerText = count.value.toString()
}) // effect 的回调立即执行

count.value++
// div.innerText = count.value.toString() 执行第2次

count.value++
// div.innerText = count.value.toString() 执行第3次

const data = reactive({
  flag: true,
  a: 'A',
  b: 'B',
  c: 'C',
})

effect(() => {
  data.flag ? data.a + data.b + data.c : data.b + data.c
})

// targetMap = {
//   data: {
//     flag: {
//       effect: 1
//     },
//     a: {
//       effect: 1
//     },
//     b: {
//       effect: 1
//     },
//     c: {
//       effect: 1
//     }
//   }
// }

data.flag = false
