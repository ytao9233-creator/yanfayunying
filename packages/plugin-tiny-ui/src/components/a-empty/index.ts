import { defineComponent, h } from 'vue'

export const AEmpty = defineComponent({
  name: 'AEmpty',
  props: {
    description: {
      type: String,
      default: 'No Data',
    },
    imageSize: {
      type: Number,
      default: 100,
    },
  },
  setup(props) {
    return () => {
      return h('div', { class: 'tiny-empty' }, [
        h(
          'div',
          {
            class: 'tiny-empty__image',
            style: {
              width: `${props.imageSize}px`,
              height: `${props.imageSize}px`,
              background: '#f5f5f5',
              borderRadius: '4px',
              display: 'inline-block',
            },
          },
          // Placeholder for image, maybe add an icon later if needed
          []
        ),
        h('p', { class: 'tiny-empty__description' }, props.description),
      ])
    }
  },
})

export default AEmpty
