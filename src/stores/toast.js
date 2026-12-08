import { ref } from 'vue'

export const toasts = ref([])
let _id = 0
const timers = new Map()

export function dismissToast(id) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  toasts.value = toasts.value.filter(t => t.id !== id)
}

export function pauseToast(id) {
  clearTimeout(timers.get(id))
  timers.delete(id)
}

export function resumeToast(id) {
  pauseToast(id)
  const item = toasts.value.find(t => t.id === id)
  if (item) timers.set(id, setTimeout(() => dismissToast(id), item.type === 'error' ? 10000 : 5000))
}

export function toast(message, type = 'success') {
  const id = _id++
  toasts.value.push({ id, message, type })
  resumeToast(id)
}

export const toastSuccess = msg => toast(msg, 'success')
export const toastError = msg => toast(msg, 'error')
