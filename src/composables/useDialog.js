import { watch, nextTick, onBeforeUnmount } from 'vue'

// Native dialogs provide focus containment, Escape handling, and focus restoration.
export function useDialog(dialog, isOpen, onClose) {
  watch(isOpen, async (open) => {
    await nextTick()
    const element = dialog.value
    if (!element || open !== isOpen()) return
    if (open && !element.open) element.showModal()
    if (!open && element.open) element.close()
  }, { immediate: true })

  onBeforeUnmount(() => dialog.value?.close())

  function onBackdrop(event) {
    if (event.target !== dialog.value) return
    const rect = dialog.value.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose()
  }

  return { onBackdrop }
}
