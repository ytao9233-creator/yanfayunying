import type { AxiosInstance, AxiosResponse } from 'axios'
import type { RequestClientConfig, RequestClientOptions } from './types'
import axios from 'axios'
import qs from 'qs'
import { InterceptorManager } from './modules/interceptor'

// Helper functions inlined from @vben/utils
function isString(val: any): val is string {
  return typeof val === 'string'
}

function merge(target: any, source: any) {
  if (!source) return target
  return { ...target, ...source }
}

function bindMethods(instance: any) {
  const proto = Object.getPrototypeOf(instance)
  Object.getOwnPropertyNames(proto).forEach((key) => {
    if (key !== 'constructor' && typeof instance[key] === 'function') {
      instance[key] = instance[key].bind(instance)
    }
  })
}

function getParamsSerializer(paramsSerializer: RequestClientOptions['paramsSerializer']) {
  if (isString(paramsSerializer)) {
    switch (paramsSerializer) {
      case 'brackets': {
        return (params: any) => qs.stringify(params, { arrayFormat: 'brackets' })
      }
      case 'comma': {
        return (params: any) => qs.stringify(params, { arrayFormat: 'comma' })
      }
      case 'indices': {
        return (params: any) => qs.stringify(params, { arrayFormat: 'indices' })
      }
      case 'repeat': {
        return (params: any) => qs.stringify(params, { arrayFormat: 'repeat' })
      }
    }
  }
  return paramsSerializer
}

class RequestClient {
  public addRequestInterceptor: InterceptorManager['addRequestInterceptor']

  public addResponseInterceptor: InterceptorManager['addResponseInterceptor']

  public readonly instance: AxiosInstance
  public isRefreshing = false
  public refreshTokenQueue: ((token: string) => void)[] = []

  constructor(options: RequestClientOptions = {}) {
    const defaultConfig: RequestClientOptions = {
      headers: {
        'Content-Type': 'application/json;charset=utf-8',
      },
      responseReturn: 'raw',
      timeout: 10_000,
    }
    const { ...axiosConfig } = options
    // Simple shallow merge for config
    const requestConfig = { ...defaultConfig, ...axiosConfig }

    // Deep merge headers if needed, but for now simple spread
    if (options.headers) {
      requestConfig.headers = { ...defaultConfig.headers, ...options.headers }
    }

    requestConfig.paramsSerializer = getParamsSerializer(requestConfig.paramsSerializer)
    this.instance = axios.create(requestConfig)

    bindMethods(this)

    const interceptorManager = new InterceptorManager(this.instance)
    this.addRequestInterceptor = interceptorManager.addRequestInterceptor.bind(interceptorManager)
    this.addResponseInterceptor = interceptorManager.addResponseInterceptor.bind(interceptorManager)
  }

  public delete<T = any>(url: string, config?: RequestClientConfig): Promise<T> {
    return this.request<T>(url, { ...config, method: 'DELETE' })
  }

  public get<T = any>(url: string, config?: RequestClientConfig): Promise<T> {
    return this.request<T>(url, { ...config, method: 'GET' })
  }

  public getBaseUrl() {
    return this.instance.defaults.baseURL
  }

  public post<T = any>(url: string, data?: any, config?: RequestClientConfig): Promise<T> {
    return this.request<T>(url, { ...config, data, method: 'POST' })
  }

  public put<T = any>(url: string, data?: any, config?: RequestClientConfig): Promise<T> {
    return this.request<T>(url, { ...config, data, method: 'PUT' })
  }

  public async request<T>(url: string, config: RequestClientConfig): Promise<T> {
    try {
      const response: AxiosResponse<T> = await this.instance({
        url,
        ...config,
        ...(config.paramsSerializer
          ? { paramsSerializer: getParamsSerializer(config.paramsSerializer) }
          : {}),
      })
      return response as T
    } catch (error: any) {
      throw error.response ? error.response.data : error
    }
  }
}

export { RequestClient }
