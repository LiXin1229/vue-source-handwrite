import { reactive, ref, watch } from '../../index'
;(function () {
  const data = reactive({
    count: 1,
  })
  watch(
    () => data.count,
    (val, oldVal) => {
      console.log(val, oldVal)
    }
  )
  console.log(data.count++)
})()

console.log('--------------------')

const proxy = reactive({
  count: 10,
})
watch(
  () => proxy,
  (val) => {}
)
watch(proxy, (val) => {})
watch(
  () => proxy.count,
  (val) => {}
)

console.log('--------------------')

const data = ref(20)
watch(data, (val) => {})
watch(
  () => data.value,
  (val) => {}
)

console.log('--------------------')

const obj = ref({
  count: 30,
})
watch(
  () => obj.value,
  (val) => {
    val.count
  }
)
watch(obj, (val) => {
  val.count
})

console.log('--------------------')

const num = ref(40)
watch([obj, () => proxy, () => num.value], ([val1, val2, val3]) => {})
