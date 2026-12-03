import { describe, it, expect, beforeEach } from 'vitest'
import { Service } from '../service/Service'
import { ApplyPluginsType } from '../types/enums'

describe('Service - Config Integration', () => {
  let service: Service

  beforeEach(() => {
    service = new Service({
      cwd: process.cwd(),
      plugins: [],
      presets: [],
    })
  })

  describe('configInstance', () => {
    it('应该在构造函数中创建配置实例', () => {
      expect(service.configInstance).toBeDefined()
      expect(service.configInstance.cwd).toBe(process.cwd())
    })
  })

  describe('collectConfigDefinitions', () => {
    it('应该从插件收集配置定义', async () => {
      // 模拟插件注册
      service.plugins = {
        'test-plugin': {
          id: 'test-plugin',
          key: 'testPlugin',
          apply: async () => {},
          config: {
            schema: (zod: any) => zod.string(),
            default: 'test-value',
          },
        },
      }

      // 调用私有方法（通过类型断言）
      ;(service as any).collectConfigDefinitions()

      expect(service.configInstance.definitions.has('testPlugin')).toBe(true)
    })
  })

  describe('setConfig', () => {
    it('应该加载和合并配置', async () => {
      // 注册一个简单的插件
      service.plugins = {
        'test-plugin': {
          id: 'test-plugin',
          key: 'testPlugin',
          apply: async () => {},
          config: {
            default: { value: 'default' },
          },
        },
      }

      // 模拟用户配置
      service.configInstance.userConfig = {
        testPlugin: { value: 'user' },
      }

      await service.setConfig()

      expect(service.config).toBeDefined()
      expect(service.config.testPlugin).toEqual({ value: 'user' })
    })

    it('应该应用 modifyDefaultConfig hook', async () => {
      // 注册 hook
      service.hooks['modifyDefaultConfig'] = [
        {
          key: 'modifyDefaultConfig',
          pluginId: 'test-plugin',
          fn: async (config: any) => {
            return {
              ...config,
              modified: true,
            }
          },
        },
      ]

      await service.setConfig()

      expect(service.config.modified).toBe(true)
    })

    it('应该应用 modifyConfig hook', async () => {
      // 注册 hook
      service.hooks['modifyConfig'] = [
        {
          key: 'modifyConfig',
          pluginId: 'test-plugin',
          fn: async (config: any) => {
            return {
              ...config,
              finalModified: true,
            }
          },
        },
      ]

      await service.setConfig()

      expect(service.config.finalModified).toBe(true)
    })
  })

  describe('setPaths', () => {
    it('应该设置默认路径', async () => {
      await service.setPaths()

      expect(service.paths).toBeDefined()
      expect(service.paths.cwd).toBe(service.cwd)
      expect(service.paths.absSrcPath).toContain('/src')
      expect(service.paths.absTmpPath).toContain('/.boe')
    })

    it('应该应用 modifyPaths hook', async () => {
      // 注册 hook
      service.hooks['modifyPaths'] = [
        {
          key: 'modifyPaths',
          pluginId: 'test-plugin',
          fn: async (paths: any) => {
            return {
              ...paths,
              customPath: '/custom',
            }
          },
        },
      ]

      await service.setPaths()

      expect(service.paths.customPath).toBe('/custom')
    })
  })
})
