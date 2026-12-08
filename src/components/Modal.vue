<template>
  <dialog ref="dialog" class="modal-container" :style="{ maxWidth: width }" :aria-labelledby="titleId" @cancel.prevent="requestClose" @click="onBackdrop">
    <div class="modal-header">
      <div><span class="eyebrow">THE TRAVEL JOURNAL</span><h2 :id="titleId">{{ title }}</h2></div>
      <button type="button" class="icon-btn modal-close" :disabled="busy" :aria-label="t('common.close')" @click="requestClose"><Icon name="close" /></button>
    </div>
    <div v-if="error || busy" class="modal-feedback" :class="{ 'is-error': error }" :role="error ? 'alert' : 'status'" aria-atomic="true">
      <strong>{{ error ? t('feedback.failed') : t('feedback.processing') }}</strong>
      <p>{{ error || t('feedback.wait') }}</p>
    </div>
    <div class="modal-body"><slot /></div>
    <div v-if="$slots.footer" class="modal-footer"><slot name="footer" /></div>
  </dialog>
</template>
<script setup>
import { ref, useId } from 'vue'
import { useDialog } from '../composables/useDialog'
import { useI18n } from '../i18n'
import Icon from './Icon.vue'
const props = defineProps({ show: Boolean, busy: Boolean, error: { type: String, default: '' }, title: { type: String, default: '' }, width: { type: String, default: '520px' } })
const emit = defineEmits(['close'])
const { t } = useI18n()
const dialog = ref(null)
const titleId = useId()
function requestClose() { if (!props.busy) emit('close') }
const { onBackdrop } = useDialog(dialog, () => props.show, requestClose)
</script>
<style scoped>
.modal-container { position: fixed; inset: 0; margin: auto; width: calc(100% - 32px); max-height: calc(100dvh - 48px); padding: 0; border: 1px solid var(--border); border-radius: 18px; background: var(--bg-card); color: var(--text-primary); box-shadow: var(--shadow-lg); }
.modal-container[open] { animation: arrive .18s ease-out; }
.modal-container::backdrop { background: var(--bg-overlay); backdrop-filter: blur(5px); }
.modal-header { display: flex; align-items: center; justify-content: space-between; gap: 16px; padding: 25px 28px 20px; border-bottom: 1px solid var(--border-light); }
.modal-header .eyebrow { font-size: 0.75rem; margin-bottom: 6px; }
.modal-header h2 { font-family: var(--font-display); font-size: 1.2rem; font-weight: 600; }
.modal-close { flex-shrink: 0; color: var(--text-secondary); }
.modal-body { padding: 26px 28px; }
.modal-feedback { position: sticky; top: 0; z-index: 2; padding: 16px 28px; border-bottom: 1px solid #b7c7ae; background: #edf5e7; color: #26452f; font-size: .875rem; }
.modal-feedback p { margin-top: 5px; line-height: 1.75; }
.modal-feedback.is-error { color: #8a241b; background: #fff0ec; border-color: #e4b4a9; }
.modal-footer { padding: 18px 28px; border-top: 1px solid var(--border-light); display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 10px; background: #fbfbf7; }
@keyframes arrive { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (max-width: 520px) { .modal-header { padding: 20px; } .modal-body { padding: 22px 20px; } .modal-footer { padding: 16px 20px; } }
</style>
