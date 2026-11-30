import type { VNode, ComponentOptions } from 'vue'

export function isValidElement(element: VNode) {
  return (
    isVueOptions(element) ||
    (element &&
      typeof element === 'object' &&
      'componentOptions' in element &&
      'context' in element &&
      (element as any).tag !== undefined)
  ) // remove text node
}

export function isVnode(element: VNode): boolean {
  return (
    element &&
    typeof element === 'object' &&
    'componentOptions' in element &&
    'context' in element &&
    (element as any).tag !== undefined
  )
}

export function isVueOptions(options: ComponentOptions) {
  return options && (typeof options.template === 'string' || typeof options.render === 'function')
}

export function composeExport<T0 extends {}, T1 extends {}>(s0: T0, s1: T1): T0 & T1 {
  return Object.assign(s0, s1)
}
