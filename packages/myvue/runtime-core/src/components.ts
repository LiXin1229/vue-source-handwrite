export type Component = FunctionalComponent | ComponentOptions

type FunctionalComponent = (props: any, ctx: any) => any

export interface ComponentOptions {
  setup?: (props: any, ctx: any) => (() => any) | void
  render?: (data: any) => any
  data?: () => any
}

export type Data = Record<string, unknown>
