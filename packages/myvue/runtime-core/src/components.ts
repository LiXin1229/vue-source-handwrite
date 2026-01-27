export type Component = FunctionalComponent | ComponentOptions

type FunctionalComponent = (props: any, ctx: any) => any

interface ComponentOptions {
  setup?: (props: any, ctx: any) => (() => any) | void
  render?: () => any
}

export type Data = Record<string, unknown>
