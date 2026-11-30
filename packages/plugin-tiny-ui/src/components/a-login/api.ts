import { authRequestClient } from '@boe/plugin-request'

export interface LoginParams {
  username?: string
  password?: string
  loginType?: string
  providerId?: string
}

export const loginApi = (data: LoginParams) => {
  return authRequestClient.post('/authAPI/auth/ldap/account/login', data)
}
