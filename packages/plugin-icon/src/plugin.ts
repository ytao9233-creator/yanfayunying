import { z } from 'zod'
import { PluginAPI } from '@boe/compiler'
import path from 'path'
import { fileURLToPath } from 'url'
import fs from 'fs-extra'
import fg from 'fast-glob'
import { optimize } from 'svgo'

// ESM compatible __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

export default () => ({
  async apply(api: PluginAPI) {
    api.describe({
      key: 'icon',
      config: {
        schema: z.object({
          svgDir: z.string().optional(),
        }),
        default: {
          svgDir: 'assets/icon',
        },
      },
    })

    const config = api.config?.icon || {}
    const svgDir = config.svgDir || 'assets/icon'
    const absIconDir = path.resolve(api.cwd, svgDir)

    // 框架级全局图标目录
    const globalIconDir = path.resolve(__dirname, 'assets/icon')

    // 1. Virtual Module IDs
    const tinyVirtualModuleId = 'virtual:boe-icon/opentiny/'
    const svgVirtualModuleId = 'virtual:boe-icon/svg/'
    const allIconsVirtualModuleId = 'virtual:boe-icon/all'
    const runtimeVirtualModuleId = 'virtual:boe-icon/runtime'

    const getTinyIcons = async () => {
      const tinyIconDir = path.resolve(api.cwd, 'node_modules/@opentiny/vue-icon/lib')
      if (!(await fs.pathExists(tinyIconDir))) return []
      const files = await fg('*.js', { cwd: tinyIconDir })
      return files.map((f) => {
        const base = f.replace('.js', '')
        // convert to PascalCase: arrow-down -> IconArrowDown
        const pascal =
          'Icon' +
          base
            .split('-')
            .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
            .join('')
        return { name: pascal, id: f.replace('.js', '') }
      })
    }

    const findSvgFile = (baseName: string) => {
      const names = [
        baseName, // MaterialSearch
        baseName.charAt(0).toLowerCase() + baseName.slice(1), // materialSearch
        baseName.replace(/[A-Z]/g, (m, offset) => (offset > 0 ? '-' : '') + m.toLowerCase()), // material-search
      ]
      // 先查找项目级图标
      for (const name of names) {
        const p = path.join(absIconDir, `${name}.svg`)
        if (fs.existsSync(p)) return { name, isGlobal: false }
      }
      // 再查找框架级图标
      for (const name of names) {
        const p = path.join(globalIconDir, `${name}.svg`)
        if (fs.existsSync(p)) return { name, isGlobal: true }
      }
      return null
    }

    const BoeIconVitePlugin = () => {
      return {
        name: 'boe-icon-vite-plugin',
        resolveId(id: string) {
          if (
            id.startsWith(tinyVirtualModuleId) ||
            id.startsWith(svgVirtualModuleId) ||
            id === allIconsVirtualModuleId ||
            id === runtimeVirtualModuleId ||
            id === 'virtual:boe-icon/AIcon'
          ) {
            return '\0' + id
          }
        },
        async load(id: string) {
          if (id === '\0' + runtimeVirtualModuleId) {
            return `
              import { AIcon, setIconRegistry } from '@boe/plugin-icon';
              import registry from '${allIconsVirtualModuleId}';
              setIconRegistry(registry);
              export default () => ({
                onAppCreated({ app }) {
                  app.component('AIcon', AIcon);
                }
              });
            `
          }

          if (id === '\0' + 'virtual:boe-icon/AIcon') {
            return `
              import { AIcon, setIconRegistry } from '@boe/plugin-icon';
              import registry from '${allIconsVirtualModuleId}';
              setIconRegistry(registry);
              export default AIcon;
            `
          }
          if (id === '\0' + allIconsVirtualModuleId) {
            const tinyIconsList = await getTinyIcons()

            // 收集项目级 SVG 图标
            const projectSvgFiles = (await fs.pathExists(absIconDir))
              ? await fg('**/*.svg', { cwd: absIconDir })
              : []
            const projectSvgIcons = projectSvgFiles.map((f) => ({
              name: f.replace('.svg', '').replace(/[\/\\]/g, '-'),
              file: f.replace('.svg', ''),
              isGlobal: false,
            }))

            // 收集框架级 SVG 图标
            const globalSvgFiles = (await fs.pathExists(globalIconDir))
              ? await fg('**/*.svg', { cwd: globalIconDir })
              : []
            const globalSvgIcons = globalSvgFiles.map((f) => ({
              name: f.replace('.svg', '').replace(/[\/\\]/g, '-'),
              file: f.replace('.svg', ''),
              isGlobal: true,
            }))

            // 合并所有 SVG 图标（项目级优先）
            const allSvgIcons = [...projectSvgIcons, ...globalSvgIcons]
            const seenNames = new Set<string>()
            const uniqueSvgIcons = allSvgIcons.filter((icon) => {
              if (seenNames.has(icon.name)) return false
              seenNames.add(icon.name)
              return true
            })

            let code = `import { defineAsyncComponent } from 'vue';\nexport default {\n`

            // Add Tiny Icons (lazily)
            for (const icon of tinyIconsList) {
              code += `  "${icon.name}": defineAsyncComponent(() => import('${tinyVirtualModuleId}${icon.name}')),\n`
              // Also add simple name without 'Icon' prefix for convenience
              const simpleName = icon.name.startsWith('Icon') ? icon.name.slice(4) : icon.name
              code += `  "${simpleName}": defineAsyncComponent(() => import('${tinyVirtualModuleId}${icon.name}')),\n`
            }

            // Add SVG Icons
            for (const icon of uniqueSvgIcons) {
              const prefix = icon.isGlobal ? 'global:' : ''
              code += `  "${icon.name}": defineAsyncComponent(() => import('${svgVirtualModuleId}${prefix}${icon.file}')),\n`
            }

            code += `};`
            return code
          }

          if (id.startsWith('\0' + tinyVirtualModuleId)) {
            const iconName = id.replace('\0' + tinyVirtualModuleId, '')
            return `
              import { ${iconName} } from '@opentiny/vue-icon';
              import { defineComponent, h } from 'vue';
              const IconComponent = ${iconName}();
              export default IconComponent;
            `
          }

          if (id.startsWith('\0' + svgVirtualModuleId)) {
            let fileName = id.replace('\0' + svgVirtualModuleId, '')
            let isGlobal = false

            // 检查是否是框架级图标
            if (fileName.startsWith('global:')) {
              fileName = fileName.replace('global:', '')
              isGlobal = true
            }

            const filePath = isGlobal
              ? path.join(globalIconDir, `${fileName}.svg`)
              : path.join(absIconDir, `${fileName}.svg`)

            if (await fs.pathExists(filePath)) {
              const svgContent = await fs.readFile(filePath, 'utf-8')
              const svgoPlugins = [
                {
                  name: 'preset-default',
                },
                'cleanupListOfValues',
                {
                  name: 'removeAttrs',
                  params: {
                    attrs: '(class|style|fill|stroke)',
                  },
                },
                {
                  name: 'addAttributesToSVGElement',
                  params: {
                    attributes: [{ fill: 'currentColor' }],
                  },
                },
              ] as any

              const result = optimize(svgContent, {
                path: filePath,
                plugins: svgoPlugins,
              })

              return `
                import { defineComponent, h } from 'vue';
                export default defineComponent({
                  name: '${fileName.replace(/[\/\\]/g, '-')}',
                  render() {
                    return h('span', {
                        class: 'boe-icon boe-icon-svg',
                        style: { display: 'inline-block', width: '1em', height: '1em', verticalAlign: 'middle' }
                    }, [
                      h('i', {
                        style: { display: 'block', width: '100%', height: '100%' },
                        innerHTML: \`${result.data}\`
                      })
                    ])
                  }
                });
              `
            }
          }
        },
      }
    }

    // 2. Component Resolver
    const BoeIconResolver = (name: string) => {
      if (name === 'AIcon') {
        return {
          name: 'default',
          from: 'virtual:boe-icon/AIcon',
        }
      }
      if (name.startsWith('AIcon')) {
        const iconSuffix = name.slice(5) // "MaterialSearch"

        // Local SVG first
        const matchedFile = findSvgFile(iconSuffix)
        if (matchedFile) {
          const prefix = matchedFile.isGlobal ? 'global:' : ''
          return {
            name: 'default',
            from: `${svgVirtualModuleId}${prefix}${matchedFile.name}`,
          }
        }

        // Fallback to OpenTiny
        const tinyIconName = 'Icon' + iconSuffix
        return {
          name: 'default',
          from: `${tinyVirtualModuleId}${tinyIconName}`,
        }
      }
    }

    api.modifyViteConfig((config: any) => {
      config.plugins = config.plugins || []
      config.plugins.push(BoeIconVitePlugin())

      config.componentResolvers = config.componentResolvers || []
      config.componentResolvers.push(BoeIconResolver)

      return config
    })
  },
})
