import { requestClient } from '@boe/plugin-request'

/**
 * 文件下载
 */
export const downloadFile = async (url: string, filename?: string) => {
  try {
    const response = await requestClient.request(url, {
      method: 'GET',
      responseType: 'blob',
    })

    const blob = new Blob([response.data])
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename || 'download'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  } catch (error) {
    console.error('下载失败:', error)
    throw error
  }
}

/**
 * 导出Excel
 */
export const exportExcel = async (url: string, params: any, filename: string) => {
  try {
    const response = await requestClient.request(url, {
      method: 'GET',
      params,
      responseType: 'blob',
    })

    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  } catch (error) {
    console.error('导出失败:', error)
    throw error
  }
}

/**
 * 上传文件
 */
export const uploadFile = async (url: string, file: File, params?: any) => {
  const formData = new FormData()
  formData.append('file', file)

  if (params) {
    Object.keys(params).forEach((key) => {
      formData.append(key, params[key])
    })
  }

  return requestClient.request(url, {
    method: 'POST',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })
}

/**
 * 图片上传（带预览）
 */
export const uploadImage = async (url: string, file: File): Promise<{ url: string }> => {
  const formData = new FormData()
  formData.append('file', file)

  const response = await requestClient.request(url, {
    method: 'POST',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  })

  return response.data
}
