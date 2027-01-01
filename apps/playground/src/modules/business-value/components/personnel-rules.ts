import { ref } from 'vue'

export type PersonnelRule = {
  id: number
  direction: string
  subdivision: string
  domain: string
  contact: string
}

export const personnelContacts = ['顾清', '何俊', '沈亦然', '林岚', '陈立群', '方雨', '秦朗', '谢云', '王琳', '赵启', '郭敏', '郑楠', '柳岩', '周倩', '宋知远', '韩雪', '陈默', '李蔓', '周颂', '何清', '林一舟', '周远']

export const personnelRules = ref<PersonnelRule[]>([
  { id: 1, direction: 'AI+园区', subdivision: '智慧城市', domain: '智慧城市中心', contact: '顾清' },
  { id: 2, direction: 'AI+制造', subdivision: '智能制造', domain: '智能制造中心', contact: '何俊' },
  { id: 3, direction: 'AI+交通', subdivision: '智慧交通', domain: '交通业务中心', contact: '林岚' },
  { id: 4, direction: 'AI+医疗', subdivision: '智慧医疗', domain: '医疗业务中心', contact: '陈立群' },
  { id: 5, direction: 'AI+零售', subdivision: '智慧零售', domain: '零售数字化中心', contact: '沈亦然' },
  { id: 6, direction: 'AI+能源', subdivision: '技术平台', domain: '技术平台中心', contact: '何俊' },
  { id: 7, direction: 'AI+供应链', subdivision: '供应链', domain: '供应链中心', contact: '林岚' },
  { id: 8, direction: '全选', subdivision: '全选', domain: '全选', contact: '顾清' },
])

export function defaultContact(project: Pick<PersonnelRule, 'direction' | 'subdivision' | 'domain'>) {
  const fields = ['direction', 'subdivision', 'domain'] as const
  let match: PersonnelRule | undefined
  let bestScore = -1
  for (const rule of personnelRules.value) {
    if (!fields.every(field => rule[field] === '全选' || rule[field] === project[field])) continue
    const score = fields.filter(field => rule[field] !== '全选').length
    if (score > bestScore) {
      match = rule
      bestScore = score
    }
  }
  return match?.contact
}
