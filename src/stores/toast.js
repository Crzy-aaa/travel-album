import { ref } from 'vue'

export const toasts = ref([])
let _id = 0

export function toast(message, type = 'success') {
  const id = _id++
  toasts.value.push({ id, message, type })
  setTimeout(() => {
    toasts.value = toasts.value.filter(t => t.id !== id)
  }, 3500)
}

export const toastSuccess = msg => toast(msg, 'success')
export const toastError = msg => toast(msg, 'error')
