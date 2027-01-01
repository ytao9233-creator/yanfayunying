export interface FormilyOpenTinyResolverOptions {
  /**
   * prefix for components used in templates
   *
   * @default ""
   */
  prefix?: string
}

const components = [
  'AForm',
  'AFormItem',
  'AFormLayout',
  'AFormStep',
  'AFormTab',
  'AFormCollapse',
  'AFormButtonGroup',
  'AFormDialog',
  'AFormDrawer',
  'ASubmit',
  'AReset',
  'AArrayCards',
  'AArrayCollapse',
  'AArrayItems',
  'AArrayTable',
  'AArrayTabs',
  'ACheckbox',
  'ACascader',
  'ADatePicker',
  'AEditable',
  'AInput',
  'AGrid',
  'AInputNumber',
  'APassword',
  'APreviewText',
  'ARadio',
  'ASelect',
  'ASpace',
  'ASwitch',
  'ATimePicker',
  'ATransfer',
  'AUpload',
]

const paramCase = (str: string) =>
  str
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .slice(1)

export function FormilyOpenTinyResolver(options: FormilyOpenTinyResolverOptions = {}) {
  const { prefix = '' } = options
  return {
    type: 'component',
    resolve: (name: string) => {
      if (prefix && !name.startsWith(prefix)) return

      const sliceName = name.slice(prefix.length)
      if (components.includes(sliceName)) {
        const kebabName = paramCase(sliceName)
        // Login 组件来自 @boe/plugin-tiny-ui，其他从 @formily/tiny-vue
        const isLogin = sliceName === 'Login'
        const from = isLogin ? '@boe/plugin-tiny-ui' : '@formily/tiny-vue'
        const sideEffects = isLogin
          ? `@boe/plugin-tiny-ui/dist/${kebabName}/${kebabName}.css`
          : `@formily/tiny-vue/dist/${kebabName}/${kebabName}.css`
        return {
          name: sliceName,
          from,
          sideEffects,
        }
      }
    },
  }
}
