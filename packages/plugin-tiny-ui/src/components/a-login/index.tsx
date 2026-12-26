import { defineComponent, h } from 'vue'
import { FormProvider, createSchemaField } from '@formily/vue'
import { AFormItem } from '../a-form-item'
import { AInput } from '../a-input'
import { APassword } from '../a-password'
import { ACheckbox } from '../a-checkbox'
import { AVerifyCode } from './AVerifyCode'
import { ASubmit } from '../a-submit'
import { useLoginPresenter } from './presenter'
import defaultBg from './bg-default.png'
// import { loginSchema } from "./schema"; // Removed static import
import './style'

const { SchemaField } = createSchemaField({
  components: {
    AFormItem,
    AInput,
    APassword,
    ACheckbox,
    AVerifyCode,
  },
})

export const ALogin = defineComponent({
  name: 'ALogin',
  setup() {
    const {
      form,
      loading,
      activeTab,
      tabs,
      handleSubmit,
      handleTabChange,
      config,
      schema,
      isAgreed,
    } = useLoginPresenter()

    return () => {
      const protocolDisabled = config.hasProtocol && !isAgreed.value

      return h(
        'div',
        {
          class: 'a-login-container',
          style: { backgroundImage: `url(${config.bgSrc || defaultBg})` },
        },
        [
          h('div', { class: 'a-login-wrapper' }, [
            h('div', { class: 'a-login-welcome-text' }, [
              h('div', { class: 'welcome-title' }, config.welcomeTitle),
              h('div', { class: 'welcome-sub-title' }, config.title),
            ]),
            h(
              'div',
              {
                class: 'a-login-box',
                style: config.formBgSrc ? { backgroundImage: `url(${config.formBgSrc})` } : {},
              },
              [
                config.showFormLogo && config.logoSrc
                  ? h('div', { class: 'a-login-logo' }, [
                      h('img', { src: config.logoSrc, alt: 'logo' }),
                    ])
                  : null,
                h('div', { class: 'a-login-title' }, [
                  config.isTitlePrefix && config.titlePrefix
                    ? h('span', { class: 'a-login-title-prefix' }, config.titlePrefix)
                    : null,
                  config.title || '登录',
                ]),
                config.isTabs && tabs.length > 1
                  ? h('div', { class: 'a-login-tabs' }, [
                      h(
                        'div',
                        { class: 'a-login-tabs-nav' },
                        tabs.map((tab) =>
                          h(
                            'div',
                            {
                              class: ['a-login-tab-item', { active: activeTab.value === tab.name }],
                              onClick: () => handleTabChange(tab.name),
                            },
                            tab.label
                          )
                        )
                      ),
                    ])
                  : null,
                h(FormProvider, { form }, () => [
                  h('div', { class: 'a-login-form' }, [h(SchemaField, { schema: schema.value })]),
                  config.hasProtocol
                    ? h('div', { class: 'a-login-protocol' }, [
                        h(ACheckbox, {
                          modelValue: isAgreed.value,
                          'onUpdate:modelValue': (value: boolean) => {
                            isAgreed.value = value
                          },
                        }),
                        h('span', {
                          class: 'a-login-protocol-text',
                          innerHTML: config.protocolText,
                        }),
                      ])
                    : null,
                  h('div', { class: 'a-login-form-group' }, [
                    h(
                      ASubmit,
                      {
                        onSubmit: () => {
                          if (protocolDisabled) {
                            return
                          }
                          handleSubmit()
                        },
                        class: [
                          'a-login-submit-btn',
                          {
                            'a-login-submit-btn-loading': loading.value,
                            disabled: protocolDisabled,
                          },
                        ],
                        disabled: loading.value || protocolDisabled,
                      },
                      () => (loading.value ? '登录中...' : '登 录')
                    ),
                  ]),
                ]),
                h('div', { class: 'a-login-footer-links' }, [
                  h('span', { class: 'link-item' }, '忘记密码'),
                  h('span', { class: 'link-item' }, [
                    '没有账号？',
                    h('a', { href: '#' }, '立即注册'),
                  ]),
                ]),
              ]
            ),
            config?.footerText ? h('div', { class: 'a-login-footer' }, config.footerText) : null,
          ]),
        ]
      )
    }
  },
})

export default ALogin
