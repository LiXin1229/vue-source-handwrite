export const TO_DISPLAY_STRING = Symbol(`toDisplayString`)
export const CREATE_TEXT = Symbol(`createTextVNode`)
export const CREATE_ELEMENT_VNODE = Symbol(`createElementVNode`)

export const helperNameMap: Record<symbol, string> = {
  [TO_DISPLAY_STRING]: `toDisplayString`,
  [CREATE_TEXT]: `createTextVNode`,
  [CREATE_ELEMENT_VNODE]: `createElementVNode`,
}
