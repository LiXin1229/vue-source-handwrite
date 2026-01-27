import { patchProp } from '../patchProp'

type Style = Record<string, string> | null

export function patchStyle(el: Element, prev: Style, next: Style) {
  const style = (el as HTMLElement).style

  if (next) {
    if (prev) {
      for (const key in prev) {
        if (next[key] == null) {
          style.setProperty(key, '')
        }
      }
    }

    for (const key in next) {
      style[key as any] = next[key]
    }
  } else {
    el.removeAttribute('style')
  }
}
