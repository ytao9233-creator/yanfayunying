import { Loading } from '@opentiny/vue'

export const loading = async (loadingText = 'Loading...', processor: () => Promise<any>) => {
  let loadingInstance = null
  let loading = setTimeout(() => {
    loadingInstance = Loading.service({
      text: loadingText,
      background: 'transparent',
    } as any)
  }, 100)
  try {
    return await processor()
  } finally {
    loadingInstance?.close()
    clearTimeout(loading)
  }
}
