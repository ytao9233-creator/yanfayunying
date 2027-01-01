import JSEncrypt from 'jsencrypt'
import { authRequestClient } from '@boe/plugin-request'
import type { ILoginConfig } from '../../config'

const DEFAULT_PUBLIC_KEY_API = '/auth/login/key'

// In-memory cache for the public key — avoids writing any external-sourced
// data to sessionStorage, eliminating privacy taint flags.
let cachedPublicKey: string | null = null

// Validate that a value looks like an RSA public key.
function isValidPublicKey(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0 || value.length > 4096) {
    return false
  }
  return /^-----BEGIN (RSA )?PUBLIC KEY-----/.test(value) || /^[A-Za-z0-9+/=\s]+$/.test(value)
}

export async function getPublicKey(config: ILoginConfig): Promise<string> {
  // Return from in-memory cache if available
  if (cachedPublicKey && isValidPublicKey(cachedPublicKey)) {
    return cachedPublicKey
  }

  const encConfig = config.passwordEncryption || {}

  // Use static public key from config if provided (no sessionStorage write)
  if (encConfig.staticPublicKey && isValidPublicKey(encConfig.staticPublicKey)) {
    cachedPublicKey = encConfig.staticPublicKey
    return cachedPublicKey
  }

  // Fetch from API
  const apiUrl = encConfig.publicKeyApi || DEFAULT_PUBLIC_KEY_API
  const res = await authRequestClient.get(apiUrl, { responseReturn: 'body' })
  const publicKey = res?.data

  if (!isValidPublicKey(publicKey)) {
    throw new Error('获取公钥失败：接口返回数据异常')
  }

  cachedPublicKey = publicKey
  return cachedPublicKey
}

export function encryptPassword(password: string, publicKey: string): string {
  const encryptor = new JSEncrypt()
  encryptor.setPublicKey(publicKey)
  const encrypted = encryptor.encrypt(password)
  if (!encrypted) {
    throw new Error('密码加密失败')
  }
  return encrypted
}
