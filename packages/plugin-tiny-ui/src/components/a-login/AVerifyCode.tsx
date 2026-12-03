import { defineComponent, h, ref, onBeforeUnmount, PropType } from 'vue'
import { pluginConfig } from '../../config'

export const AVerifyCode = defineComponent({
  name: 'AVerifyCode',
  props: {
    value: String,
    placeholder: String,
    prefix: String,
    disabled: Boolean,
    onChange: Function as PropType<(val: string) => void>,
  },
  emits: ['update:value', 'change'],
  setup(props, { emit }) {
    const isCounting = ref(false)
    const count = ref(pluginConfig.login.verifyWait || 60)
    let timer: any = null

    const startCountdown = () => {
      if (isCounting.value) return
      isCounting.value = true
      count.value = pluginConfig.login.verifyWait || 60

      timer = setInterval(() => {
        count.value--
        if (count.value <= 0) {
          clearInterval(timer)
          isCounting.value = false
          count.value = pluginConfig.login.verifyWait || 60
        }
      }, 1000)
    }

    onBeforeUnmount(() => {
      if (timer) clearInterval(timer)
    })

    const onInput = (e: Event) => {
      const val = (e.target as HTMLInputElement).value
      emit('update:value', val)
      emit('change', val)
    }

    return () =>
      h('div', { class: 'a-verify-code-input' }, [
        h('div', { class: 'a-input-wrapper' }, [
          props.prefix ? h('i', { class: `a-input-prefix ${props.prefix}` }) : null,
          h('input', {
            class: 'a-input-inner',
            value: props.value,
            onInput,
            placeholder: props.placeholder,
            disabled: props.disabled,
          }),
          h('span', { class: 'a-verify-btn-divider' }, '|'),
          h(
            'span',
            {
              class: ['a-verify-btn', { disabled: isCounting.value }],
              onClick: startCountdown,
            },
            isCounting.value ? `${count.value}s` : '获取验证码'
          ),
        ]),
      ])
  },
})
