import type { Directive } from 'vue'
import { installTablePreview } from '../vendor/boe/table-module-runtime.js'
const disposers = new WeakMap<HTMLElement, () => void>()
export const vBoeTable: Directive<HTMLElement> = {
  mounted(el) {
    disposers.set(el, installTablePreview(el))
  },
  beforeUnmount(el) {
    disposers.get(el)?.()
    disposers.delete(el)
  },
}
