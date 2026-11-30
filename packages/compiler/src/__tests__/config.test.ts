import { describe, it, expect, beforeEach } from 'vitest'
import { Config } from '../config/Config'
import { z } from 'zod'
import * as fs from 'fs'
import * as path from 'path'

describe('Config', () => {
  let config: Config
  const testCwd = path.join(__dirname, '__fixtures__', 'config-test')

  beforeEach(() => {
    config = new Config({
      cwd: testCwd,
      configFile: 'test.config',
    })
  })

  describe('registerDefinition', () => {
    it('应该注册配置定义', () => {
      config.registerDefinition({
        key: 'alias',
        schema: z.record(z.string(), z.string()),
        default: { '@': './src' },
      })

      expect(config.definitions.has('alias')).toBe(true)
      expect(config.definitions.get('alias')?.key).toBe('alias')
    })
  })

  describe('getDefaultConfig', () => {
    it('应该返回所有默认配置', () => {
      config.registerDefinition({
        key: 'alias',
        default: { '@': './src' },
      })

      config.registerDefinition({
        key: 'title',
        default: 'My App',
      })

      const defaults = config.getDefaultConfig()

      expect(defaults).toEqual({
        alias: { '@': './src' },
        title: 'My App',
      })
    })

    it('应该忽略没有默认值的配置', () => {
      config.registerDefinition({
        key: 'alias',
        schema: z.record(z.string(), z.string()),
      })

      const defaults = config.getDefaultConfig()

      expect(defaults).toEqual({})
    })
  })

  describe('mergeConfig', () => {
    it('应该深度合并配置', () => {
      const defaultConfig = {
        a: 1,
        b: { c: 2, d: 3 },
      }

      const userConfig = {
        a: 10,
        b: { d: 30, e: 40 },
      }

      const merged = config.mergeConfig({ defaultConfig, userConfig })

      expect(merged).toEqual({
        a: 10,
        b: { c: 2, d: 30, e: 40 },
      })
    })

    it('应该处理 null 和 undefined', () => {
      const defaultConfig = { a: 1 }
      const userConfig = null

      const merged = config.mergeConfig({ defaultConfig, userConfig })

      expect(merged).toEqual({ a: 1 })
    })
  })

  describe('validateConfig', () => {
    it('应该验证通过有效配置', async () => {
      config.registerDefinition({
        key: 'alias',
        schema: z.record(z.string(), z.string()),
      })

      const result = await config.validateConfig({
        alias: { '@': './src' },
      })

      expect(result.valid).toBe(true)
      expect(result.errors).toBeUndefined()
    })

    it('应该验证失败无效配置', async () => {
      config.registerDefinition({
        key: 'alias',
        schema: z.record(z.string(), z.string()),
      })

      const result = await config.validateConfig({
        alias: 123, // 应该是对象
      })

      expect(result.valid).toBe(false)
      expect(result.errors).toBeDefined()
      expect(result.errors?.length).toBeGreaterThan(0)
    })

    it('应该支持函数形式的 schema', async () => {
      config.registerDefinition({
        key: 'alias',
        schema: (zod) => zod.record(zod.string(), zod.string()),
      })

      const result = await config.validateConfig({
        alias: { '@': './src' },
      })

      expect(result.valid).toBe(true)
    })
  })

  describe('formatValidationErrors', () => {
    it('应该格式化验证错误', () => {
      const errors = [
        { key: 'alias', message: 'Expected object, received number' },
        { key: 'title', message: 'Expected string, received number' },
      ]

      const formatted = config.formatValidationErrors(errors)

      expect(formatted).toContain('Configuration validation failed')
      expect(formatted).toContain('❌ alias: Expected object, received number')
      expect(formatted).toContain('❌ title: Expected string, received number')
    })
  })
})
