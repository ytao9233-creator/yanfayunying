/**
 * 人员名录：原型里「发送预览」「会签人」「分发给谁」都要显示工号和部门，
 * 之前只有一串姓名，下拉里分不出同名的人，也没法核对工号。
 * 工号/部门在这里集中维护一份，其它地方只按姓名查。
 */
export interface Person {
  name: string
  no: string
  dept: string
}

export const people: Person[] = [
  { name: '顾清', no: '100201', dept: '业务价值统筹推进组' },
  { name: '何俊', no: '100315', dept: '智能制造中心' },
  { name: '沈亦然', no: '100427', dept: '零售数字化中心' },
  { name: '林岚', no: '100508', dept: '交通业务中心' },
  { name: '陈立群', no: '100619', dept: '医疗业务中心' },
  { name: '方雨', no: '100704', dept: '供应链中心' },
  { name: '秦朗', no: '100812', dept: '企业服务中心' },
  { name: '谢云', no: '100923', dept: '技术平台中心' },
  { name: '王琳', no: '101034', dept: '财务共享中心' },
  { name: '赵启', no: '101145', dept: 'PMO' },
  { name: '郭敏', no: '101256', dept: '智能制造事业部' },
  { name: '郑楠', no: '101367', dept: '零售数字化中心' },
  { name: '柳岩', no: '101478', dept: '智慧城市中心' },
  { name: '周倩', no: '101589', dept: '金融科技中心' },
  { name: '宋知远', no: '101690', dept: '医疗业务中心' },
  { name: '韩雪', no: '101701', dept: '供应链中心' },
  { name: '陈默', no: '101812', dept: '智慧城市中心' },
  { name: '李蔓', no: '101923', dept: '智能制造中心' },
  { name: '周颂', no: '102034', dept: '交通业务中心' },
  { name: '何清', no: '102145', dept: '零售数字化中心' },
  { name: '林一舟', no: '102256', dept: '技术平台中心' },
  { name: '周远', no: '102367', dept: '业务价值统筹推进组' },
]

export const peopleNames = people.map(person => person.name)

export function personOf(name: string): Person | undefined {
  return people.find(person => person.name === name)
}

export function personLabel(name: string) {
  const person = personOf(name)
  return person ? `${person.name}（${person.no} · ${person.dept}）` : name
}

export function deptOf(name: string) {
  return personOf(name)?.dept || '集团'
}

export function empNoOf(name: string) {
  return personOf(name)?.no || '—'
}
