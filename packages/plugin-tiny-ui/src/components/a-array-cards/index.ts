import { defineComponent, h } from 'vue'
import { Card, Row } from '@opentiny/vue'
import { AEmpty } from '../a-empty'
import { ArrayField } from '@formily/core'
import { useField, useFieldSchema, RecursionField } from '@formily/vue'
import { observer } from '@formily/reactive-vue'
import { ISchema } from '@formily/json-schema'
import { stylePrefix } from '../__builtins__/configs'
import { AArrayBase } from '../a-array-base'
import { composeExport } from '../__builtins__/shared/utils'

const isAdditionComponent = (schema: ISchema) => {
  return schema['x-component']?.indexOf('Addition') > -1
}

const isIndexComponent = (schema: ISchema) => {
  return schema['x-component']?.indexOf('Index') > -1
}

const isRemoveComponent = (schema: ISchema) => {
  return schema['x-component']?.indexOf('Remove') > -1
}

const isMoveUpComponent = (schema: ISchema) => {
  return schema['x-component']?.indexOf('MoveUp') > -1
}

const isMoveDownComponent = (schema: ISchema) => {
  return schema['x-component']?.indexOf('MoveDown') > -1
}

const isOperationComponent = (schema: ISchema) => {
  return (
    isAdditionComponent(schema) ||
    isRemoveComponent(schema) ||
    isMoveDownComponent(schema) ||
    isMoveUpComponent(schema)
  )
}
const ArrayCardsInner = observer(
  defineComponent({
    name: 'AArrayCards',
    inheritAttrs: false,
    props: ['onChange'],
    setup(props, { attrs }) {
      const fieldRef = useField<ArrayField>()
      const schemaRef = useFieldSchema()
      const prefixCls = `${stylePrefix}-array-cards`
      const { getKey, keyMap } = AArrayBase.useKey(schemaRef.value)

      return () => {
        const field = fieldRef.value
        const schema = schemaRef.value
        const dataSource = Array.isArray(field.value) ? field.value : []
        if (!schema) throw new Error('can not found schema object')

        const renderItems = () => {
          return dataSource?.map((item, index) => {
            const items = Array.isArray(schema.items)
              ? schema.items[index] || schema.items[0]
              : schema.items

            const title = h(
              'span',
              {},
              {
                default: () => [
                  h(
                    RecursionField,
                    {
                      schema: items,
                      name: index,
                      filterProperties: (schema: ISchema) => {
                        if (!isIndexComponent(schema)) return false
                        return true
                      },
                      onlyRenderProperties: true,
                    },
                    {}
                  ),
                  attrs.title || field.title,
                ],
              }
            )
            const extra = h(
              'span',
              {},
              {
                default: () => [
                  h(
                    RecursionField,
                    {
                      schema: items,
                      name: index,
                      filterProperties: (schema: ISchema) => {
                        if (!isOperationComponent(schema)) return false
                        return true
                      },
                      onlyRenderProperties: true,
                    },
                    {}
                  ),
                  attrs.extra,
                ],
              }
            )
            const content = h(
              RecursionField,
              {
                schema: items,
                name: index,
                filterProperties: (schema: ISchema) => {
                  if (isIndexComponent(schema)) return false
                  if (isOperationComponent(schema)) return false
                  return true
                },
              },
              {}
            )
            return h(
              AArrayBase.Item,
              {
                key: getKey(item, index),
                index,
                record: item,
              },
              {
                default: () =>
                  h(
                    Card,
                    {
                      shadow: 'never',
                      ...attrs,
                      class: [`${prefixCls}-item`].concat((attrs as any).class),
                    },
                    {
                      default: () => [content],
                      header: () =>
                        h(
                          Row,
                          {
                            type: 'flex',
                            justify: 'space-between',
                          },
                          {
                            default: () => [title, extra],
                          }
                        ),
                    }
                  ),
              }
            )
          })
        }
        const renderAddition = () => {
          return schema.reduceProperties((addition, schema) => {
            if (isAdditionComponent(schema)) {
              return h(
                RecursionField,
                {
                  schema,
                  name: 'addition',
                },
                {}
              )
            }
            return addition
          }, null)
        }
        const renderEmpty = () => {
          if (dataSource?.length) return
          return h(
            Card,
            {
              class: [`${prefixCls}-item`],
              shadow: 'never',
              ...attrs,
              header: attrs.title || field.title,
            },
            {
              default: () => h(AEmpty, { props: { description: 'No Data', imageSize: 100 } }, {}),
            }
          )
        }

        return h(
          'div',
          {
            class: [prefixCls],
          },
          h(
            AArrayBase,
            {
              keyMap,
            },
            {
              default: () => {
                return [renderEmpty(), renderItems(), renderAddition()]
              },
            }
          )
        )
      }
    },
  })
)

export const AArrayCards = composeExport(ArrayCardsInner, {
  Index: AArrayBase.Index,
  SortHandle: AArrayBase.SortHandle,
  Addition: AArrayBase.Addition,
  Remove: AArrayBase.Remove,
  MoveDown: AArrayBase.MoveDown,
  MoveUp: AArrayBase.MoveUp,
  useArray: AArrayBase.useArray,
  useIndex: AArrayBase.useIndex,
  useRecord: AArrayBase.useRecord,
})

export default AArrayCards

import './style'
