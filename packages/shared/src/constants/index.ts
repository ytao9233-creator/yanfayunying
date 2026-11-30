/**
 * 公共常量定义
 */

/**
 * 默认分页大小
 */
export const DEFAULT_PAGE_SIZE = 10

/**
 * 默认分页大小选项
 */
export const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

/**
 * 默认日期格式
 */
export const DEFAULT_DATE_FORMAT = 'YYYY-MM-DD'

/**
 * 默认日期时间格式
 */
export const DEFAULT_DATETIME_FORMAT = 'YYYY-MM-DD HH:mm:ss'

/**
 * 默认时间格式
 */
export const DEFAULT_TIME_FORMAT = 'HH:mm:ss'

/**
 * HTTP状态码
 */
export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
  BAD_GATEWAY: 502,
  SERVICE_UNAVAILABLE: 503,
} as const

/**
 * 本地存储键名前缀
 */
export const STORAGE_PREFIX = 'boe_'

/**
 * Token存储键名
 */
export const TOKEN_KEY = `${STORAGE_PREFIX}token`

/**
 * 用户信息存储键名
 */
export const USER_INFO_KEY = `${STORAGE_PREFIX}user_info`

/**
 * 语言存储键名
 */
export const LOCALE_KEY = `${STORAGE_PREFIX}locale`

/**
 * 主题存储键名
 */
export const THEME_KEY = `${STORAGE_PREFIX}theme`
