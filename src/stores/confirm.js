import { ref } from 'vue'

export const confirmState = ref(null)

export function showConfirm(message, okText = '确认') {
  return new Promise(resolve => {
    confirmState.value = { message, okText, resolve }
  })
}
