import type { Plugin } from '@boe/core'
import './theme-vars.css'
import './index.css'

import type { RuntimePlugin } from '@boe/runtime'

import TinyThemeTool from '@opentiny/vue-theme/theme-tool'
import { defaultTheme } from './default-theme'

export default () => {
  return {
    onAppCreated() {
      const themeTool = new TinyThemeTool()
      // Apply default theme on startup
      themeTool.changeTheme(defaultTheme)
      console.log('[BOE Theme] Applied default theme:', defaultTheme.name)
    },
    exports: [],
  } as RuntimePlugin
}
