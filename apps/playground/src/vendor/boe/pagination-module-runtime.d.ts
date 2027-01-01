export interface PaginationJumper extends HTMLElement {
  querySelector(selectors: 'input'): HTMLInputElement
}

export interface PaginationRuntime {
  renderSizeSelect(
    sizes: number[],
    currentSize: number,
    onChange: (size: number) => void
  ): HTMLSelectElement
  renderJumper(current: number, total: number, onChange: (page: number) => void): PaginationJumper
  renderMini(
    container: HTMLElement,
    current: number,
    total: number,
    onChange: (page: number) => void
  ): void
  install(root?: ParentNode): () => void
}

export const pagination: PaginationRuntime
