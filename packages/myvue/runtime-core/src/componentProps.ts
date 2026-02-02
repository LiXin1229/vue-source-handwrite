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

export function updateProps(
  instance: ComponentInternalInstance,
  prevProps: Data | null,
  nextProps: Data | null
) {
  if (prevProps === null) prevProps = {}
  if (nextProps === null) nextProps = {}

  let hasPropsChanged = false
  const nextKeys = Object.keys(nextProps)
  if (nextKeys.length !== Object.keys(prevProps).length) {
    hasPropsChanged = true
  } else {
    for (let i = 0; i < nextKeys.length; i++) {
      const key = nextKeys[i]
      if (nextProps[key] !== prevProps[key]) {
        instance.props[key] = nextProps[key]
        hasPropsChanged = true
      }
    }
  }

  if (hasPropsChanged) {
    for (const key in instance.props) {
      // 循环props
      if (!(key in nextProps)) {
        delete instance.props[key]
      }
    }
    return true
  }
  return false
}
