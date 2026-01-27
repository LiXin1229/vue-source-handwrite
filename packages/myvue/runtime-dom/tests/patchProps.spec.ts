import { describe, expect, test } from 'vitest'
import { h, patchProp, render } from '@myvue/runtime-dom'

describe('runtime-dom: props patching', () => {
  test('basic', () => {
    const el = document.createElement('div')
    patchProp(el, 'id', null, 'foo')
    expect(el.id).toBe('foo')
    // prop with string value should be set to empty string on null values
    patchProp(el, 'id', null, null)
    expect(el.id).toBe('')
    expect(el.getAttribute('id')).toBe(null)
  })

  test.skip('value', () => {
    const el = document.createElement('input')
    patchProp(el, 'value', null, 'foo')
    expect(el.value).toBe('foo')
    patchProp(el, 'value', null, null)
    expect(el.value).toBe('')
    expect(el.getAttribute('value')).toBe(null)
    const obj = {}
    patchProp(el, 'value', null, obj)
    console.log(el)
    expect(el.value).toBe(obj.toString())
    expect((el as any)._value).toBe(obj)

    const option = document.createElement('option')
    patchProp(option, 'textContent', null, 'foo')
    expect(option.value).toBe('foo')
    expect(option.getAttribute('value')).toBe(null)
    patchProp(option, 'value', null, 'foo')
    expect(option.value).toBe('foo')
    expect(option.getAttribute('value')).toBe('foo')
  })

  test('patch props', () => {
    const root = document.createElement('div')
    render(h('div', { style: { color: 'blue', fontSize: '16px' } }, 'hello'), root)

    const el = root.children[0] as HTMLElement
    expect(el.style.cssText.replace(/\s/g, '')).toBe('color:blue;font-size:16px;')

    render(h('div', { style: { color: 'red' } }, 'hello'), root)
    expect(el.style.cssText.replace(/\s/g, '')).toBe('color:red;')

    render(h('div', { a: 1 }, 'hello'), root)
    expect(el.getAttribute('a')).toBe('1')
    expect(el.getAttribute('style')).toBe(null)
  })

  test.skip('patch value for select', () => {
    const root = document.createElement('div')
    render(
      h('select', { value: 'foo' }, [
        h('option', { value: 'foo' }, 'foo'),
        h('option', { value: 'bar' }, 'bar'),
      ]),
      root
    )
    const el = root.children[0] as HTMLSelectElement
    expect(el.value).toBe('foo')

    render(
      h('select', { value: 'baz' }, [
        h('option', { value: 'foo' }, 'foo'),
        h('option', { value: 'baz' }, 'baz'),
      ]),
      root
    )
    expect(el.value).toBe('baz')
  })
})
