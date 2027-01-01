import { defineComponent, h } from 'vue'
import { Grid as TinyGrid } from '@opentiny/vue'
import { boeEmptySvg } from './boe-empty'

const BoeEmpty = defineComponent({
  name: 'BoeEmpty',
  setup() {
    return () =>
      h('div', { class: 'boe-grid-empty' }, [
        h('div', {
          class: 'boe-grid-empty__image',
          style: { color: '#d9d9d9' },
          innerHTML: boeEmptySvg,
        }),
        h('p', { class: 'boe-grid-empty__text' }, '暂无数据'),
      ])
  },
})

export const AGrid = defineComponent({
  name: 'AGrid',
  inheritAttrs: true,
  setup(props, { attrs, slots }) {
    return () => {
      const mergedSlots = {
        ...slots,
        empty: slots.empty ? slots.empty : () => h(BoeEmpty),
      }
      return h(
        TinyGrid,
        {
          ...attrs,
        },
        mergedSlots
      )
    }
  },
})

export default AGrid

import './style'
