import { watch, nextTick, onBeforeUnmount } from 'vue'
import { registerDialog, unregisterDialog } from '../stores/dialogs'

// Native dialogs provide focus containment, Escape handling, and focus restoration.
export function useDialog(dialog, isOpen, onClose) {
  watch(isOpen, async (open) => {
    await nextTick()
    const element = dialog.value
    if (!element || open !== isOpen()) return
    if (open && !element.open) {
      element.showModal()
      registerDialog(element)
    }
    if (!open && element.open) {
      unregisterDialog(element)
      element.close()
    }
  }, { immediate: true })

  onBeforeUnmount(() => {
    unregisterDialog(dialog.value)
    dialog.value?.close()
  })

  function onBackdrop(event) {
    if (event.target !== dialog.value) return
    const rect = dialog.value.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) onClose()
  }

  return { onBackdrop }
}
