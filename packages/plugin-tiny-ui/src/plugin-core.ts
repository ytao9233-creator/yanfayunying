import { RuntimePlugin } from '@boe/runtime'
import { pluginConfig } from './config'
import { TinyLoading } from '@opentiny/vue'

export default () => {
  return {
    onAppCreated({ app, config }) {
      app.directive('loading', TinyLoading.directive)
      if (config?.title) {
        pluginConfig.title = config.title
      }
      if (config?.login) {
        Object.assign(pluginConfig.login, config.login)
      }
      if (config?.manualDownload) {
        Object.assign(pluginConfig.manualDownload, config.manualDownload)
      }
      if (config?.userCenter) {
        pluginConfig.userCenter = pluginConfig.userCenter || {}
        Object.assign(pluginConfig.userCenter, config.userCenter)
      }
      if (config?.menu) {
        Object.assign(pluginConfig.menu, config.menu)
      }
    },
  } as RuntimePlugin
}
