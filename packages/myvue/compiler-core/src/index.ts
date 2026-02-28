import { baseParse } from './parse'
import { transform } from './transform'

export * from './parse'
export * from './ast'

export function compile(template: string) {
  const ast = baseParse(template)
  transform(ast)
  return ast
}
