import { shallowRef } from 'vue'

const stack = []
export const activeDialog = shallowRef(null)

export function registerDialog(element) {
  if (!stack.includes(element)) stack.push(element)
  activeDialog.value = stack.at(-1) || null
}

export function unregisterDialog(element) {
  const index = stack.indexOf(element)
  if (index !== -1) stack.splice(index, 1)
  activeDialog.value = stack.at(-1) || null
}
