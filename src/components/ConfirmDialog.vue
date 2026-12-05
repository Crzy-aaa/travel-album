<template>
  <Modal :show="!!confirmState" :title="t('common.confirm')" width="420px" @close="handle(false)">
    <p class="confirm-msg">{{ confirmState?.message }}</p>
    <template #footer><button class="btn btn-outline" autofocus @click="handle(false)">{{ t('common.cancel') }}</button><button class="btn btn-danger" @click="handle(true)">{{ confirmState?.okText }}</button></template>
  </Modal>
</template>
<script setup>
import { confirmState } from '../stores/confirm'
import { useI18n } from '../i18n'
import Modal from './Modal.vue'
const { t } = useI18n()
function handle(ok) { const resolve = confirmState.value?.resolve; confirmState.value = null; resolve?.(ok) }
</script>
<style scoped>
.confirm-msg { font-size: .9rem; line-height: 1.9; color: var(--text-secondary); overflow-wrap: anywhere; }
</style>
