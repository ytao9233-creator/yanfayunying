import type { Component, DefineComponent } from 'vue'
import { defineComponent } from 'vue'
import { merge, each } from '@formily/shared'
import { h } from '@formily/vue'

type ListenersTransformRules = Record<string, string>

export const transformComponent = <T extends Record<string, any>>(
  tag: Component | string,
  transformRules?: ListenersTransformRules,
  defaultProps?: Partial<T>
): DefineComponent<T> => {
  return defineComponent({
    setup(props, { attrs, slots }) {
      return () => {
        let data = {
          ...attrs,
        }
        if (transformRules) {
          const listeners = transformRules
          each(listeners, (event, extract) => {
            data[`on${event[0].toUpperCase()}${event.slice(1)}`] =
              attrs[`on${extract[0].toUpperCase()}${extract.slice(1)}`]
          })
        }
        if (defaultProps) {
          data = merge(defaultProps, attrs)
        }
        return h(tag, data, slots)
      }
    },
  }) as unknown as DefineComponent<T>
}
