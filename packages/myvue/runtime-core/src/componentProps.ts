import { reactive } from '@myvue/reactivity'
import { ComponentInternalInstance, Data } from './components'

// rawProps: 虚拟节点的 props
export function initProps(instance: ComponentInternalInstance, rawProps: Data | null) {
  const props: Data = {}
  const attrs: Data = {}
  const options = instance.propsOptions // 获取组件用户的配置

  if (rawProps) {
    for (let key in rawProps) {
      if (key in options) {
        props[key] = rawProps[key]
      } else {
        attrs[key] = rawProps[key]
      }
    }
    instance.props = reactive(props) // 这里应该用shallowReactive，遵循单向数据流原则
    instance.attrs = attrs
  }
}
