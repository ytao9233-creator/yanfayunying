import { defineComponent, h, shallowRef, watch, defineAsyncComponent } from 'vue'

// This will be replaced or provided by the Vite plugin's virtual module in the app context
// For the library build, we use a fallback or a way to inject it
let registry: any = null

export const setIconRegistry = (r: any) => {
  registry = r
}

export const AIcon = defineComponent({
  name: 'AIcon',
  props: {
    name: {
      type: String,
      required: true,
    },
  },
  setup(props) {
    const iconComp = shallowRef<any>(null)

    watch(
      () => props.name,
      (name) => {
        if (!name) {
          iconComp.value = null
          return
        }

        if (registry && registry[name]) {
          iconComp.value = registry[name]
        } else {
          // Warning in dev
          if (process.env.NODE_ENV !== 'production') {
            console.warn(`[AIcon] Icon "${name}" not found in registry.`)
          }
          iconComp.value = null
        }
      },
      { immediate: true }
    )

    return () => (iconComp.value ? h(iconComp.value) : null)
  },
})
