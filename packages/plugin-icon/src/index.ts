import type { RuntimePlugin } from '@boe/runtime'
import { AIcon } from './components/AIcon'

export default () => {
  return {
    onAppCreated({ app }) {
      app.component('AIcon', AIcon)
      app.component('AIcon', AIcon)
    },
  } as RuntimePlugin
}

export { AIcon, setIconRegistry } from './components/AIcon'
