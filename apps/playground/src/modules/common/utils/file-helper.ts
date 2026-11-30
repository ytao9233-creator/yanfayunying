/**
 * 文件处理辅助函数
 */

/**
 * 文件验证结果
 */
export interface FileValidationResult {
  /** 是否有效 */
  valid: boolean
  /** 错误消息 */
  message?: string
}

/**
 * 文件上传前验证
 * @param file 文件对象
 * @param maxSize 最大文件大小（MB），默认10MB
 * @param allowedTypes 允许的文件扩展名，默认['.xlsx', '.xls']
 * @returns 验证结果
 */
export const validateFile = (
  file: File,
  maxSize: number = 10,
  allowedTypes: string[] = ['.xlsx', '.xls']
): FileValidationResult => {
  // 检查文件大小
  const sizeMB = file.size / 1024 / 1024
  if (sizeMB > maxSize) {
    return {
      valid: false,
      message: `文件大小不能超过${maxSize}MB，当前文件大小为${sizeMB.toFixed(2)}MB`,
    }
  }

  // 检查文件类型
  const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
  if (!allowedTypes.includes(fileExt)) {
    return {
      valid: false,
      message: `只支持${allowedTypes.join(', ')}格式的文件，当前文件格式为${fileExt}`,
    }
  }

  return { valid: true }
}

/**
 * 下载文件
 * @param blob 文件Blob对象
 * @param filename 文件名
 */
export const downloadFile = (blob: Blob, filename: string): void => {
  try {
    const url = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(url)
  } catch (error) {
    console.error('文件下载失败:', error)
    throw new Error('文件下载失败')
  }
}

/**
 * 根据响应头获取文件名
 * @param response 响应对象
 * @param defaultName 默认文件名
 * @returns 文件名
 */
export const getFilenameFromResponse = (
  response: any,
  defaultName: string = 'download.xlsx'
): string => {
  try {
    const contentDisposition = response.headers?.['content-disposition']
    if (contentDisposition) {
      const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/)
      if (filenameMatch && filenameMatch[1]) {
        let filename = filenameMatch[1].replace(/['"]/g, '')
        // 处理URL编码的文件名
        filename = decodeURIComponent(filename)
        return filename
      }
    }
  } catch (error) {
    console.warn('解析文件名失败:', error)
  }
  return defaultName
}

/**
 * 生成带时间戳的文件名
 * @param prefix 文件名前缀
 * @param extension 文件扩展名（包含点号，如'.xlsx'）
 * @returns 文件名
 */
export const generateFilename = (prefix: string, extension: string = '.xlsx'): string => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5)
  return `${prefix}_${timestamp}${extension}`
}

/**
 * 读取文件内容为Base64
 * @param file 文件对象
 * @returns Base64字符串
 */
export const readFileAsBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // 移除data:*/*;base64,前缀
      const base64 = result.split(',')[1]
      resolve(base64)
    }
    reader.onerror = () => {
      reject(new Error('文件读取失败'))
    }
    reader.readAsDataURL(file)
  })
}

/**
 * 读取文件内容为文本
 * @param file 文件对象
 * @param encoding 编码格式，默认'UTF-8'
 * @returns 文本内容
 */
export const readFileAsText = (file: File, encoding: string = 'UTF-8'): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      resolve(reader.result as string)
    }
    reader.onerror = () => {
      reject(new Error('文件读取失败'))
    }
    reader.readAsText(file, encoding)
  })
}

/**
 * 格式化文件大小
 * @param bytes 字节数
 * @param decimals 小数位数，默认2
 * @returns 格式化后的文件大小字符串
 */
export const formatFileSize = (bytes: number, decimals: number = 2): string => {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB']

  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i]
}

/**
 * 检查文件是否为Excel文件
 * @param file 文件对象
 * @returns 是否为Excel文件
 */
export const isExcelFile = (file: File): boolean => {
  const excelTypes = [
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ]
  const excelExtensions = ['.xls', '.xlsx']

  const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()

  return excelTypes.includes(file.type) || excelExtensions.includes(fileExt)
}

/**
 * 检查文件是否为图片
 * @param file 文件对象
 * @returns 是否为图片
 */
export const isImageFile = (file: File): boolean => {
  return file.type.startsWith('image/')
}

/**
 * 批量下载文件
 * @param files 文件列表 { blob: Blob, filename: string }[]
 * @param delay 每个文件下载间隔（毫秒），默认100ms
 */
export const downloadMultipleFiles = async (
  files: Array<{ blob: Blob; filename: string }>,
  delay: number = 100
): Promise<void> => {
  for (let i = 0; i < files.length; i++) {
    const { blob, filename } = files[i]
    downloadFile(blob, filename)

    // 添加延迟，避免浏览器阻止多个下载
    if (i < files.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, delay))
    }
  }
}
