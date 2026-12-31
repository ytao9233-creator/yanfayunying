export interface ButtonRegistryEntry {
  element: string
  baseClass: string
  variants: Readonly<Record<string, string>>
  sizes: Readonly<Record<string, string>>
  defaultVariant: string | null
  defaultSize: string | null
}

export interface ButtonRuntime {
  registry: Readonly<Record<string, ButtonRegistryEntry>>
  install(root: HTMLButtonElement | undefined): HTMLButtonElement | undefined
  installAll(scope?: ParentNode): void
  sync(root: HTMLButtonElement | undefined): HTMLButtonElement | undefined
  setLoading(root: HTMLButtonElement, loading: boolean): HTMLButtonElement
  setDisabled(root: HTMLButtonElement, disabled: boolean): HTMLButtonElement
  setVariant(root: HTMLButtonElement, variant: string): HTMLButtonElement
  setSize(root: HTMLButtonElement, size: string): HTMLButtonElement
  setSplitOpen(root: HTMLElement, open: boolean): HTMLElement
}

export const button: ButtonRuntime
