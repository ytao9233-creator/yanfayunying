import type {
  AxiosRequestConfig,
  AxiosResponse,
  CreateAxiosDefaults,
  InternalAxiosRequestConfig,
} from 'axios'

type ExtendOptions<T = any> = {
  /**
   * Parameter serialization method. Presets:
   * - brackets: ids[]=1&ids[]=2&ids[]=3
   * - comma: ids=1,2,3
   * - indices: ids[0]=1&ids[1]=2&ids[2]=3
   * - repeat: ids=1&ids=2&ids=3
   */
  paramsSerializer?:
    | 'brackets'
    | 'comma'
    | 'indices'
    | 'repeat'
    | AxiosRequestConfig<T>['paramsSerializer']
  /**
   * Response data return method.
   * - raw: Raw AxiosResponse, including headers, status, etc.
   * - body: Returns the BODY part of the response (checks success status, ignores code check).
   * - data: Destructures the BODY data, returns only the data node (checks status and code).
   */
  responseReturn?: 'body' | 'data' | 'raw' | 'array'
}
type RequestClientConfig<T = any> = AxiosRequestConfig<T> & ExtendOptions<T>

type RequestResponse<T = any> = AxiosResponse<T> & {
  config: RequestClientConfig<T>
}

type RequestContentType =
  | 'application/json;charset=utf-8'
  | 'application/octet-stream;charset=utf-8'
  | 'application/x-www-form-urlencoded;charset=utf-8'
  | 'multipart/form-data;charset=utf-8'

type RequestClientOptions = CreateAxiosDefaults & ExtendOptions

interface RequestInterceptorConfig {
  fulfilled?: (
    config: ExtendOptions & InternalAxiosRequestConfig
  ) =>
    | (ExtendOptions & InternalAxiosRequestConfig<any>)
    | Promise<ExtendOptions & InternalAxiosRequestConfig<any>>
  rejected?: (error: any) => any
}

interface ResponseInterceptorConfig<T = any> {
  fulfilled?: (response: RequestResponse<T>) => Promise<RequestResponse> | RequestResponse
  rejected?: (error: any) => any
}

type MakeErrorMessageFn = (message: string, error: any) => void

interface HttpResponse<T = any> {
  code: number
  data: T
  message: string
}

export type {
  HttpResponse,
  MakeErrorMessageFn,
  RequestClientConfig,
  RequestClientOptions,
  RequestContentType,
  RequestInterceptorConfig,
  RequestResponse,
  ResponseInterceptorConfig,
}
