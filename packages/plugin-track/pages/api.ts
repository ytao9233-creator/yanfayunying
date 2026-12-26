import { requestClient } from '@boe/plugin-request'

/** 操作日志列表（分页） */
export const getOpList = (params: {
  username?: string
  fromDatetime?: number
  toDatetime?: number
  pageNum: number
  pageSize: number
}) => {
  return requestClient.request('/api/aiiss/EventTracking/getOpeLog', {
    method: 'GET',
    responseReturn: 'body',
    params,
  })
}

/** 点击类型埋点列表 */
export const listByEventTypeIsClick = () => {
  return requestClient.request('/api/aiiss/EventTracking/listByEventTypeIsClick', {
    method: 'GET',
    responseReturn: 'body',
  })
}

/** 停留时长埋点列表 */
export const listByEventTypeIsStayTime = () => {
  return requestClient.request('/api/aiiss/EventTracking/listByEventTypeIsStayTime', {
    method: 'GET',
    responseReturn: 'body',
  })
}
