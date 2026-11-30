<script setup lang="ts">
import { FormProvider, createSchemaField } from '@formily/vue'
import { TinyForm, Select as TinySelect } from '@opentiny/vue'
import { AInput } from '../a-input'
import { AFormItem } from '../a-form-item'
import { AArrayTable } from '../a-array-table'
import { AInputNumber } from '../a-input-number'

const components: any = {
  AInput,
  AFormItem,
  AArrayTable,
  AInputNumber,
  FpInput: AInput,
  FpSelect: TinySelect,
  FpGrid: AArrayTable,
  FpNumeric: AInputNumber,
}

const SchemaField = createSchemaField({ components })
const props = defineProps<{
  form: any
  schema: any
  actions?: any
}>()
</script>

<template>
  <div class="erp-dynamic-form">
    <FormProvider :form="form">
      <TinyForm :model="form.values" label-width="100px" label-position="top">
        <SchemaField :schema="schema" :scope="actions" />
      </TinyForm>
    </FormProvider>
  </div>
</template>
