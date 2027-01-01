export * from './app'
export * from './types'
export * from './plugin'

export function defineRuntimeConfig(config: import('./types').RuntimeConfig) {
  return config
}

// Re-export layout types for convenience
export type { App } from 'vue'
