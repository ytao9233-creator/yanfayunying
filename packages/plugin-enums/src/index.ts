import type { RuntimePlugin } from '@boe/runtime'
import { reactive, readonly } from 'vue'

// Internal storage
const state = reactive<Record<string, Array<[string | number, string]>>>({})

// --- Enums API ---
export const enums = {
  get(key: string, value?: string | number) {
    const list = state[key]
    if (!list) return value
    if (value === undefined) return list

    // Find label by value
    const item = list.find((item) => item[0] === value)
    return item ? item[1] : value
  },
  push(key: string, data: Array<[string | number, string]>) {
    if (!state[key]) {
      state[key] = []
    }
    state[key].push(...data)
  },
  concat(data: Record<string, Array<[string | number, string]>>) {
    Object.keys(data).forEach((key) => {
      this.push(key, data[key])
    })
  },
}

export const useEnums = () => {
  return enums
}

// --- Runtime Plugin ---
export default () =>
  ({
    onAppCreated({ config }) {
      if (config?.enums) {
        enums.concat(config.enums)
      }
    },
    exports: ['enums', 'useEnums'],
  }) as RuntimePlugin
