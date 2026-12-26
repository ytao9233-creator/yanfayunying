export * from './types'
export * from './app'
export * from './lifecycle'

// Type Helper for Config
import type { RuntimeConfig } from './types'
export function defineRuntimeConfig(config?: RuntimeConfig) {
  return config
}
