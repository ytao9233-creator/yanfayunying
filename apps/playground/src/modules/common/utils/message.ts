/**
 * 确认对话框
 */
export const useConfirm = async (
  message: string = '确认执行此操作吗？',
  title: string = '提示'
) => {
  return confirm(`${title}: ${message}`)
}

/**
 * 成功提示
 */
export const showSuccess = (message: string = '操作成功') => {
  console.log('[Success]', message)
  // TODO: 使用 TinyUI 的 Message 组件
}

/**
 * 错误提示
 */
export const showError = (message: string = '操作失败') => {
  console.error('[Error]', message)
  // TODO: 使用 TinyUI 的 Message 组件
}

/**
 * 警告提示
 */
export const showWarning = (message: string) => {
  console.warn('[Warning]', message)
  // TODO: 使用 TinyUI 的 Message 组件
}

/**
 * 信息提示
 */
export const showInfo = (message: string) => {
  console.info('[Info]', message)
  // TODO: 使用 TinyUI 的 Message 组件
}
