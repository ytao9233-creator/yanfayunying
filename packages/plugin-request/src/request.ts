import { defaultResponseInterceptor } from './preset-interceptors'
import { RequestClient } from './request-client/request-client'

function createRequestClient(options?: any) {
  return new RequestClient(options)
}

export const requestClient = createRequestClient({
  responseReturn: 'data',
})

// 为 requestClient 添加响应拦截器，处理嵌套的 data 结构
requestClient.addResponseInterceptor(
  defaultResponseInterceptor({
    codeField: 'success',
    dataField: 'data',
    successCode: (code: boolean) => code === true,
  })
)

export const authRequestClient = createRequestClient({
  baseURL: '/dev-api',
  responseReturn: 'data',
})

authRequestClient.addResponseInterceptor(
  defaultResponseInterceptor({
    codeField: 'success',
    dataField: 'data',
    successCode: (code: boolean) => code === true,
  })
)

export const request = requestClient.request.bind(requestClient)

export { RequestClient }
